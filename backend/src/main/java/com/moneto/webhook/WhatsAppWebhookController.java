package com.moneto.webhook;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.moneto.dto.WhatsAppMessageDTO;
import com.moneto.security.WhatsAppSignatureValidator;
import com.moneto.service.TransactionParserService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;

/**
 * Endereço que a Meta chama quando chega uma mensagem no WhatsApp.
 * A rota é pública, então a assinatura é o que garante que a chamada é verdadeira.
 */
@RestController
@RequestMapping("/api/webhook/whatsapp")
public class WhatsAppWebhookController {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppWebhookController.class);

    private final String verifyToken;
    private final WhatsAppSignatureValidator signatureValidator;
    private final TransactionParserService transactionParserService;
    private final ObjectMapper objectMapper;

    public WhatsAppWebhookController(
            @Value("${whatsapp.verify.token}") String verifyToken,
            WhatsAppSignatureValidator signatureValidator,
            TransactionParserService transactionParserService,
            ObjectMapper objectMapper
    ) {
        this.verifyToken = verifyToken;
        this.signatureValidator = signatureValidator;
        this.transactionParserService = transactionParserService;
        this.objectMapper = objectMapper;
    }

    /** A Meta chama uma vez, ao cadastrar o webhook, para provar que o endereço é nosso. */
    @GetMapping
    public ResponseEntity<String> verify(
            @RequestParam("hub.mode") String mode,
            @RequestParam("hub.verify_token") String token,
            @RequestParam("hub.challenge") String challenge
    ) {
        boolean valid = !verifyToken.isBlank() && "subscribe".equals(mode) && verifyToken.equals(token);
        return valid
                ? ResponseEntity.ok(challenge)
                : ResponseEntity.status(HttpStatus.FORBIDDEN).body("Forbidden");
    }

    /** Recebe o corpo em bytes porque a assinatura é calculada sobre o conteúdo exato. */
    @PostMapping
    public ResponseEntity<String> receive(
            @RequestHeader(value = "X-Hub-Signature-256", required = false) String signature,
            @RequestBody byte[] body
    ) throws IOException {
        if (!signatureValidator.isValid(body, signature)) {
            log.warn("Webhook do WhatsApp recusado: assinatura inválida.");
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Forbidden");
        }

        WhatsAppMessageDTO payload = objectMapper.readValue(body, WhatsAppMessageDTO.class);

        // Responde rápido e processa em segundo plano, senão a Meta reenvia a mensagem.
        values(payload).forEach(value -> {
            stream(value.getStatuses())
                    .filter(status -> "failed".equals(status.getStatus()))
                    .forEach(status -> log.warn("Falha na entrega da mensagem {}", status.getId()));

            stream(value.getMessages())
                    .filter(message -> "text".equals(message.getType()) && message.getText() != null)
                    .forEach(message -> transactionParserService.processWhatsAppMessage(
                            message.getFrom(), message.getText().getBody()));
        });

        return ResponseEntity.ok("OK");
    }

    private Stream<WhatsAppMessageDTO.Value> values(WhatsAppMessageDTO payload) {
        return stream(payload.getEntry())
                .flatMap(entry -> stream(entry.getChanges()))
                .filter(change -> "messages".equals(change.getField()))
                .map(WhatsAppMessageDTO.Change::getValue)
                .filter(Objects::nonNull);
    }

    private static <T> Stream<T> stream(List<T> list) {
        return list == null ? Stream.empty() : list.stream().filter(Objects::nonNull);
    }
}
