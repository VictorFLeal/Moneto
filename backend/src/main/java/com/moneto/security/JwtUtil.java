package com.moneto.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;

/**
 * Cria e lê os tokens JWT.
 * O access token dura pouco e abre as rotas. O refresh token dura mais e só serve para pedir outro access.
 */
@Component
public class JwtUtil {

    private static final int MIN_SECRET_BYTES = 32;
    private static final String TYPE_CLAIM = "type";
    private static final String VERSION_CLAIM = "ver";
    private static final String ACCESS = "access";
    private static final String REFRESH = "refresh";

    private final Key key;
    private final long expiration;
    private final long refreshExpiration;

    public JwtUtil(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.expiration}") long expiration,
            @Value("${jwt.refresh-expiration}") long refreshExpiration
    ) {
        byte[] bytes = secret == null ? new byte[0] : secret.getBytes(StandardCharsets.UTF_8);

        // Falha ao ligar é melhor do que subir com uma chave fraca.
        if (bytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("Defina JWT_SECRET com pelo menos 32 caracteres.");
        }

        this.key = Keys.hmacShaKeyFor(bytes);
        this.expiration = expiration;
        this.refreshExpiration = refreshExpiration;
    }

    public String generateToken(String email, int version) {
        return build(email, version, ACCESS, expiration);
    }

    public String generateRefreshToken(String email, int version) {
        return build(email, version, REFRESH, refreshExpiration);
    }

    public Optional<TokenData> readAccessToken(String token) {
        return read(token, ACCESS);
    }

    public Optional<TokenData> readRefreshToken(String token) {
        return read(token, REFRESH);
    }

    private String build(String email, int version, String type, long duration) {
        long now = System.currentTimeMillis();
        return Jwts.builder()
                .setSubject(email)
                .setId(UUID.randomUUID().toString())
                .setIssuedAt(new Date(now))
                .setExpiration(new Date(now + duration))
                .claim(TYPE_CLAIM, type)
                .claim(VERSION_CLAIM, version)
                .signWith(key, SignatureAlgorithm.HS256)
                .compact();
    }

    /** Vazio quando a assinatura não bate, o prazo venceu ou o tipo é outro. */
    private Optional<TokenData> read(String token, String expectedType) {
        try {
            Claims claims = Jwts.parserBuilder()
                    .setSigningKey(key)
                    .build()
                    .parseClaimsJws(token)
                    .getBody();

            Integer version = claims.get(VERSION_CLAIM, Integer.class);
            if (!expectedType.equals(claims.get(TYPE_CLAIM, String.class)) || version == null) {
                return Optional.empty();
            }
            return Optional.of(new TokenData(claims.getSubject(), version));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }

    public record TokenData(String email, int version) {}
}
