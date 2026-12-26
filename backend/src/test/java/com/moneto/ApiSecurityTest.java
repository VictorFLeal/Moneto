package com.moneto;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.HexFormat;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Sobe a aplicação inteira com um banco em memória e tenta quebrar as regras pela API. */
@SpringBootTest
@AutoConfigureMockMvc
class ApiSecurityTest {

    private static final AtomicInteger SEQUENCE = new AtomicInteger();
    private static final Map<String, Object> LANCAMENTO =
            Map.of("descricao", "Projeto", "tipo", "RECEITA", "valor", 100, "status", "pendente");

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    @Test
    void semTokenRecebe401() throws Exception {
        mvc.perform(get("/api/transactions")).andExpect(status().isUnauthorized());
    }

    @Test
    void refreshSoAceitaRefreshToken() throws Exception {
        JsonNode conta = registrar("start");

        mvc.perform(auth(post("/api/auth/refresh"), conta.get("token").asText())).andExpect(status().isUnauthorized());
        mvc.perform(auth(post("/api/auth/refresh"), conta.get("refreshToken").asText()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
        mvc.perform(auth(get("/api/goals"), conta.get("refreshToken").asText())).andExpect(status().isUnauthorized());
    }

    @Test
    void ninguemMexeNoLancamentoDeOutroUsuario() throws Exception {
        String dona = registrar("business").get("token").asText();
        String intruso = registrar("business").get("token").asText();

        String created = mvc.perform(auth(post("/api/business/entries"), dona, LANCAMENTO))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String url = "/api/business/entries/" + json.readTree(created).get("id").asLong();

        mvc.perform(auth(put(url), intruso, LANCAMENTO)).andExpect(status().isNotFound());
        mvc.perform(auth(delete(url), intruso)).andExpect(status().isNotFound());
        mvc.perform(auth(delete(url), dona)).andExpect(status().isNoContent());
    }

    @Test
    void modoEmpresaExigePlanoBusiness() throws Exception {
        String token = registrar("start").get("token").asText();
        mvc.perform(auth(get("/api/business/entries"), token)).andExpect(status().isForbidden());
    }

    @Test
    void trocaDeSenhaDerrubaTokensAntigos() throws Exception {
        String token = registrar("start").get("token").asText();
        var senhas = Map.of("senhaAtual", "senha-forte-1", "novaSenha", "senha-forte-2");

        mvc.perform(auth(put("/api/settings"), token, senhas)).andExpect(status().isOk());
        mvc.perform(auth(get("/api/settings"), token)).andExpect(status().isUnauthorized());
    }

    @Test
    void cofrinhoSomaRetiraENaoFicaNegativo() throws Exception {
        String token = registrar("start").get("token").asText();
        String created = mvc.perform(auth(post("/api/reserves"), token, Map.of("nome", "Viagem", "meta", 500)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String url = "/api/reserves/" + json.readTree(created).get("id").asLong();

        mvc.perform(auth(post(url + "/deposit?valor=100"), token)).andExpect(status().isOk());
        mvc.perform(auth(post(url + "/withdraw?valor=30"), token)).andExpect(jsonPath("$.valorAtual").value(70.0));
        mvc.perform(auth(post(url + "/withdraw?valor=71"), token)).andExpect(status().isBadRequest());
    }

    @Test
    void recusaTransacaoComValorNegativo() throws Exception {
        String token = registrar("start").get("token").asText();
        var transacao = Map.of("descricao", "Teste", "valor", -10, "tipo", "DESPESA", "categoria", "Outros");

        mvc.perform(auth(post("/api/transactions"), token, transacao))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.valor").exists());
    }

    @Test
    void resumoSomaReceitasEDespesas() throws Exception {
        String token = registrar("start").get("token").asText();
        lancar(token, 1000, "RECEITA", "Salário");
        lancar(token, 250.5, "DESPESA", "Mercado");

        mvc.perform(auth(get("/api/transactions/summary"), token))
                .andExpect(jsonPath("$.saldo").value(749.5))
                .andExpect(jsonPath("$.lancamentosUsados").value(2));
    }

    @Test
    void planoStartListaLancamentosDosProximosMeses() throws Exception {
        String token = registrar("start").get("token").asText();
        String data = LocalDate.now().plusMonths(1).withDayOfMonth(5).toString();
        var salario = Map.of("descricao", "Salário", "valor", 3000, "tipo", "RECEITA", "categoria", "Salário", "data", data);

        mvc.perform(auth(post("/api/transactions"), token, salario)).andExpect(status().isOk());
        mvc.perform(auth(get("/api/transactions"), token)).andExpect(jsonPath("$[0].data").value(data));
    }

    @Test
    void ganhoFixoMostraAsProximasDatas() throws Exception {
        String token = registrar("start").get("token").asText();
        var ganho = Map.of("descricao", "Salário", "valor", 3000, "categoria", "Salário",
                "regraLancamento", "DIA_FIXO", "diaFixo", 5);
        String proximoMes = LocalDate.now().plusMonths(1).withDayOfMonth(5).toString();

        mvc.perform(auth(post("/api/recurring-incomes"), token, ganho)).andExpect(status().isOk());
        mvc.perform(auth(get("/api/recurring-incomes/upcoming"), token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].data", hasItem(proximoMes)));
    }

    @Test
    void webhookSoAceitaAssinaturaDaMeta() throws Exception {
        String body = "{\"object\":\"whatsapp_business_account\",\"entry\":[]}";

        mvc.perform(webhook(body)).andExpect(status().isForbidden());
        mvc.perform(webhook(body).header("X-Hub-Signature-256", "sha256=00")).andExpect(status().isForbidden());
        mvc.perform(webhook(body).header("X-Hub-Signature-256", assinar(body))).andExpect(status().isOk());
    }

    private void lancar(String token, double valor, String tipo, String categoria) throws Exception {
        var transacao = Map.of("descricao", "Teste", "valor", valor, "tipo", tipo, "categoria", categoria);
        mvc.perform(auth(post("/api/transactions"), token, transacao)).andExpect(status().isOk());
    }

    private JsonNode registrar(String plano) throws Exception {
        int n = SEQUENCE.incrementAndGet();
        var conta = Map.of(
                "nome", "Pessoa", "sobrenome", "Teste", "email", "pessoa" + n + "@teste.com",
                "password", "senha-forte-1", "telefone", "6799990%04d".formatted(n), "plano", plano);

        String response = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(conta)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return json.readTree(response);
    }

    private MockHttpServletRequestBuilder auth(MockHttpServletRequestBuilder request, String token) {
        return request.header("Authorization", "Bearer " + token);
    }

    private MockHttpServletRequestBuilder auth(MockHttpServletRequestBuilder request, String token, Object body)
            throws Exception {
        return auth(request, token).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
    }

    private MockHttpServletRequestBuilder webhook(String body) {
        return post("/api/webhook/whatsapp").contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private String assinar(String body) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec("segredo-da-meta".getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return "sha256=" + HexFormat.of().formatHex(mac.doFinal(body.getBytes(StandardCharsets.UTF_8)));
    }
}
