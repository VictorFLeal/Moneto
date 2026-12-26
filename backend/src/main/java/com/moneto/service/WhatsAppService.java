package com.moneto.service;

import com.moneto.util.PhoneUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Envia mensagens pela WhatsApp Cloud API.
 *
 * A Meta só permite texto livre até 24h depois da última mensagem do cliente. Para começar a conversa,
 * como no código de verificação, é obrigatório usar um modelo aprovado no painel da Meta.
 */
@Service
public class WhatsAppService {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppService.class);

    private final RestTemplate restTemplate;
    private final String apiUrl;
    private final String phoneNumberId;
    private final String accessToken;
    private final String verificationTemplate;
    private final boolean devMode;

    public WhatsAppService(
            RestTemplate restTemplate,
            @Value("${whatsapp.api.url}") String apiUrl,
            @Value("${whatsapp.phone.number.id}") String phoneNumberId,
            @Value("${whatsapp.access.token}") String accessToken,
            @Value("${whatsapp.verification.template}") String verificationTemplate,
            @Value("${whatsapp.dev-mode}") boolean devMode
    ) {
        this.restTemplate = restTemplate;
        this.apiUrl = apiUrl;
        this.phoneNumberId = phoneNumberId;
        this.accessToken = accessToken;
        this.verificationTemplate = verificationTemplate;
        this.devMode = devMode;
    }

    /** Resposta em texto livre, para quem acabou de mandar mensagem. */
    public void sendMessage(String to, String message) {
        send(to, "text", Map.of("body", message));
    }

    /** Código de verificação, com o modelo de autenticação da Meta (texto + botão de copiar). */
    public void sendVerificationCode(String to, String code) {
        if (devMode) {
            log.info("[dev] Código de verificação de {}: {}", PhoneUtils.mask(to), code);
            return;
        }

        List<Map<String, String>> parameters = List.of(Map.of("type", "text", "text", code));

        send(to, "template", Map.of(
                "name", verificationTemplate,
                "language", Map.of("code", "pt_BR"),
                "components", List.of(
                        Map.of("type", "body", "parameters", parameters),
                        Map.of("type", "button", "sub_type", "url", "index", "0", "parameters", parameters)
                )
        ));
    }

    private void send(String to, String type, Map<String, ?> content) {
        if (accessToken.isBlank() || phoneNumberId.isBlank()) {
            log.warn("WhatsApp não configurado. Mensagem não enviada.");
            return;
        }

        Map<String, Object> body = new HashMap<>();
        body.put("messaging_product", "whatsapp");
        body.put("recipient_type", "individual");
        body.put("to", to.replaceAll("\\D", ""));
        body.put("type", type);
        body.put(type, content);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(accessToken);

        try {
            restTemplate.postForEntity(
                    apiUrl + "/" + phoneNumberId + "/messages",
                    new HttpEntity<>(body, headers),
                    String.class
            );
            log.info("WhatsApp enviado para {}", PhoneUtils.mask(to));
        } catch (HttpStatusCodeException e) {
            log.error("WhatsApp recusou o envio ({}): {}", e.getStatusCode(), e.getResponseBodyAsString());
        } catch (RestClientException e) {
            log.error("Falha ao chamar o WhatsApp: {}", e.getMessage());
        }
    }
}
