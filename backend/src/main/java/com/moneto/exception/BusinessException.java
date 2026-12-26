package com.moneto.exception;

/** Regra de negócio violada. A mensagem é segura para mostrar ao usuário (HTTP 400). */
public class BusinessException extends RuntimeException {
    public BusinessException(String message) {
        super(message);
    }
}
