package com.moneto.exception;

/**
 * Recurso inexistente ou que pertence a outro usuário (HTTP 404).
 * Os dois casos têm a mesma resposta de propósito: assim ninguém descobre quais IDs existem.
 */
public class NotFoundException extends RuntimeException {
    public NotFoundException(String message) {
        super(message);
    }
}
