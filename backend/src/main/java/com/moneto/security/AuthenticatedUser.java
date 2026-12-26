package com.moneto.security;

import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;

import java.util.List;

/** Usuário do Spring Security com a versão dos tokens, usada para derrubar sessões antigas. */
public class AuthenticatedUser extends User {

    private final int tokenVersion;

    public AuthenticatedUser(String email, String password, int tokenVersion) {
        super(email, password, List.of(new SimpleGrantedAuthority("ROLE_USER")));
        this.tokenVersion = tokenVersion;
    }

    public int getTokenVersion() {
        return tokenVersion;
    }
}
