package com.moneto.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;

/**
 * Confere se a chamada do webhook veio mesmo da Meta.
 * A Meta assina o corpo com o App Secret (HMAC-SHA256) e manda o resultado em X-Hub-Signature-256.
 */
@Component
public class WhatsAppSignatureValidator {

    private static final String PREFIX = "sha256=";
    private static final String ALGORITHM = "HmacSHA256";

    private final String appSecret;

    public WhatsAppSignatureValidator(@Value("${whatsapp.app.secret}") String appSecret) {
        this.appSecret = appSecret;
    }

    public boolean isValid(byte[] body, String signature) {
        // Sem segredo configurado nada é aceito.
        if (appSecret == null || appSecret.isBlank() || signature == null || !signature.startsWith(PREFIX)) {
            return false;
        }

        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(new SecretKeySpec(appSecret.getBytes(StandardCharsets.UTF_8), ALGORITHM));
            byte[] received = HexFormat.of().parseHex(signature.substring(PREFIX.length()));

            // Comparação em tempo constante, para não dar pistas pelo tempo de resposta.
            return MessageDigest.isEqual(mac.doFinal(body), received);
        } catch (GeneralSecurityException | IllegalArgumentException e) {
            return false;
        }
    }
}
