package com.moneto.exception;

/** O plano do usuário não inclui o recurso (HTTP 403). */
public class PlanRestrictionException extends RuntimeException {
    public PlanRestrictionException(String message) {
        super(message);
    }
}
