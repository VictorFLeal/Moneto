package com.moneto.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Limita as tentativas nas rotas de autenticação por IP.
 *
 * O IP vem de getRemoteAddr() e não do cabeçalho X-Forwarded-For, que qualquer cliente pode inventar.
 * Atrás de um proxy (Railway, Render...), use FORWARD_HEADERS_STRATEGY=native: o Tomcat
 * passa a resolver o IP real aceitando o cabeçalho só quando ele vem de um proxy interno.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_MILLIS = 60_000;
    private static final int CLEANUP_THRESHOLD = 10_000;

    private final Map<String, Window> windows = new ConcurrentHashMap<>();
    private final int maxRequests;

    public RateLimitFilter(@Value("${moneto.rate-limit.auth-per-minute}") int maxRequests) {
        this.maxRequests = maxRequests;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/api/auth/");
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain chain
    ) throws ServletException, IOException {

        long now = System.currentTimeMillis();

        if (windows.size() > CLEANUP_THRESHOLD) {
            windows.values().removeIf(window -> window.expired(now));
        }

        Window window = windows.compute(request.getRemoteAddr(), (ip, current) ->
                current == null || current.expired(now)
                        ? new Window(now, 1)
                        : new Window(current.start(), current.count() + 1));

        if (window.count() > maxRequests) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader("Retry-After", "60");
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            response.getWriter().write("{\"error\":\"Muitas tentativas. Aguarde 1 minuto.\"}");
            return;
        }

        chain.doFilter(request, response);
    }

    private record Window(long start, int count) {
        boolean expired(long now) {
            return now - start > WINDOW_MILLIS;
        }
    }
}
