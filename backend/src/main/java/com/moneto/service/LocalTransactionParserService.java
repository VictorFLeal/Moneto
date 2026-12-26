package com.moneto.service;

import com.moneto.dto.ParsedTransactionDTO;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Entende frases simples como "gastei 50 no mercado" sem chamar a IA.
 * É de graça e na hora; a OpenAI só entra quando este aqui não entende.
 */
@Service
public class LocalTransactionParserService {

    private static final int FLAGS = Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE | Pattern.UNICODE_CHARACTER_CLASS;

    // Aceita 50 | 50,90 | 50.90 | 1500 | 1.500 | 1.500,00
    private static final Pattern VALOR =
            Pattern.compile("(?<![\\w.,])(?:r\\$\\s*)?(\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)(?![\\d])", FLAGS);

    private static final Pattern RECEITA =
            Pattern.compile("\\b(recebi|ganhei|salário|salario|freela|freelance|pix recebido)\\b", FLAGS);

    private static final Pattern PALAVRAS_VAZIAS =
            Pattern.compile("\\b(gastei|paguei|comprei|recebi|ganhei|reais|real|no|na|nos|nas|com|de|do|da|em|um|uma)\\b", FLAGS);

    private static final Map<String, Pattern> CATEGORIAS = new LinkedHashMap<>();

    static {
        categoria("Alimentação", "mercado", "supermercado", "ifood", "comida", "restaurante", "lanche", "padaria", "pizza", "almoço", "jantar");
        categoria("Transporte", "uber", "99", "99pop", "ônibus", "onibus", "gasolina", "transporte", "estacionamento");
        categoria("Moradia", "luz", "água", "agua", "internet", "aluguel", "condomínio", "condominio", "casa");
        categoria("Saúde", "remédio", "remedio", "farmácia", "farmacia", "médico", "medico", "consulta");
        categoria("Educação", "curso", "faculdade", "senac", "livro", "educação", "educacao");
        categoria("Lazer", "netflix", "cinema", "jogo", "lazer", "show");
        categoria("Salário", "salário", "salario");
        categoria("Freelance", "freela", "freelance");
    }

    private static void categoria(String nome, String... palavras) {
        CATEGORIAS.put(nome, Pattern.compile("\\b(" + String.join("|", List.of(palavras)) + ")\\b", FLAGS));
    }

    public ParsedTransactionDTO parseMessage(String message) {
        if (message == null || message.isBlank()) {
            return erro(message, "Mensagem vazia.");
        }

        Matcher matcher = VALOR.matcher(message);
        if (!matcher.find()) {
            return erro(message, "Não encontrei um valor na mensagem.");
        }

        BigDecimal valor = parseValor(matcher.group(1));
        if (valor.signum() <= 0) {
            return erro(message, "O valor precisa ser maior que zero.");
        }

        // Tira só o valor encontrado, para "gastei 20 no 99" continuar sendo Transporte.
        String texto = (message.substring(0, matcher.start()) + " " + message.substring(matcher.end()))
                .toLowerCase(Locale.ROOT);
        String categoria = detectarCategoria(texto);
        String descricao = limparDescricao(texto);

        ParsedTransactionDTO dto = new ParsedTransactionDTO();
        dto.setMensagemOriginal(message);
        dto.setParsed(true);
        dto.setValor(valor);
        dto.setTipo(RECEITA.matcher(texto).find() ? "RECEITA" : "DESPESA");
        dto.setCategoria(categoria);
        dto.setDescricao(descricao.isBlank() ? categoria : descricao);
        dto.setData(LocalDate.now());
        return dto;
    }

    /** No Brasil o ponto separa milhar e a vírgula separa centavos: "1.500,00" é mil e quinhentos. */
    private BigDecimal parseValor(String numero) {
        boolean pontoDeMilhar = numero.matches("\\d{1,3}(\\.\\d{3})+(,\\d{1,2})?");
        String limpo = pontoDeMilhar ? numero.replace(".", "") : numero;
        return new BigDecimal(limpo.replace(",", "."));
    }

    private String detectarCategoria(String texto) {
        return CATEGORIAS.entrySet().stream()
                .filter(entry -> entry.getValue().matcher(texto).find())
                .map(Map.Entry::getKey)
                .findFirst()
                .orElse("Outros");
    }

    private String limparDescricao(String texto) {
        String limpo = PALAVRAS_VAZIAS.matcher(texto).replaceAll(" ").replaceAll("\\s+", " ").trim();
        return limpo.isEmpty() ? "" : limpo.substring(0, 1).toUpperCase(Locale.ROOT) + limpo.substring(1);
    }

    private ParsedTransactionDTO erro(String message, String erro) {
        ParsedTransactionDTO dto = new ParsedTransactionDTO();
        dto.setMensagemOriginal(message);
        dto.setParsed(false);
        dto.setErro(erro);
        return dto;
    }
}
