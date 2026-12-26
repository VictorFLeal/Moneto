package com.moneto.security;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtUtilTest {

    private static final String SECRET = "um-segredo-de-teste-com-mais-de-32-caracteres";
    private final JwtUtil jwt = new JwtUtil(SECRET, 60_000, 120_000);

    @Test
    void guardaEmailEVersao() {
        assertThat(jwt.readAccessToken(jwt.generateToken("ana@teste.com", 3)))
                .contains(new JwtUtil.TokenData("ana@teste.com", 3));
    }

    @Test
    void naoConfundeOsTiposDeToken() {
        assertThat(jwt.readAccessToken(jwt.generateRefreshToken("ana@teste.com", 0))).isEmpty();
        assertThat(jwt.readRefreshToken(jwt.generateToken("ana@teste.com", 0))).isEmpty();
    }

    @Test
    void recusaTokenVencidoOuDeOutraChave() {
        JwtUtil vencido = new JwtUtil(SECRET, -1_000, -1_000);
        JwtUtil outraChave = new JwtUtil(SECRET + "-outra", 60_000, 60_000);

        assertThat(jwt.readAccessToken(vencido.generateToken("ana@teste.com", 0))).isEmpty();
        assertThat(jwt.readAccessToken(outraChave.generateToken("ana@teste.com", 0))).isEmpty();
        assertThat(jwt.readAccessToken("qualquer-coisa")).isEmpty();
    }

    @Test
    void naoSobeComSegredoFraco() {
        assertThatThrownBy(() -> new JwtUtil("curto", 1, 1)).isInstanceOf(IllegalStateException.class);
    }
}
