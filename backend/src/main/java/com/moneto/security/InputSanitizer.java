package com.moneto.security;

import org.springframework.stereotype.Component;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Limpa textos de entrada.
 * SQL injection é evitada pelo JPA (consultas com parâmetros) e XSS pelo React (escapa o texto),
 * então aqui basta tirar tags e espaços, sem estragar nomes como "D'Ávila".
 */
@Component
public class InputSanitizer {

    private static final Pattern EMAIL =
            Pattern.compile("^[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,}$");

    public String sanitize(String input) {
        return input == null ? null : input.replaceAll("<[^>]*>", "").trim();
    }

    public String sanitizeEmail(String email) {
        return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    public boolean isValidEmail(String email) {
        return email != null && EMAIL.matcher(email).matches();
    }
}
