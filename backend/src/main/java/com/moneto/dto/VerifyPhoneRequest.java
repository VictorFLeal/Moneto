package com.moneto.dto;

import jakarta.validation.constraints.NotBlank;

public class VerifyPhoneRequest {

    @NotBlank(message = "Informe o telefone.")
    private String telefone;
    @NotBlank(message = "Informe o código.")
    private String codigo;

    public String getTelefone() {
        return telefone;
    }

    public String getCodigo() {
        return codigo;
    }

    public void setTelefone(String telefone) {
        this.telefone = telefone;
    }

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }
}