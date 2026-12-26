package com.moneto.dto;

import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public class RegisterRequest {

    @NotBlank(message = "Informe o nome.")
    @Size(max = 60, message = "Texto muito longo.")
    private String nome;

    @NotBlank(message = "Informe o sobrenome.")
    @Size(max = 60, message = "Texto muito longo.")
    private String sobrenome;

    @NotBlank(message = "Informe o e-mail.")
    @Email(message = "E-mail inválido.")
    @Size(max = 120, message = "Texto muito longo.")
    private String email;

    @NotBlank(message = "Informe a senha.")
    @Size(min = 8, max = 72, message = "A senha deve ter de 8 a 72 caracteres.")
    private String password;

    @NotBlank(message = "Informe o WhatsApp.")
    @Size(max = 20, message = "Texto muito longo.")
    private String telefone;
    @Size(max = 20, message = "Texto muito longo.")
    private String perfil;
    @Size(max = 20, message = "Texto muito longo.")
    private String plano;

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getSobrenome() {
        return sobrenome;
    }

    public void setSobrenome(String sobrenome) {
        this.sobrenome = sobrenome;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getTelefone() {
        return telefone;
    }

    public void setTelefone(String telefone) {
        this.telefone = telefone;
    }

    public String getPerfil() {
        return perfil;
    }

    public void setPerfil(String perfil) {
        this.perfil = perfil;
    }

    public String getPlano() {
        return plano;
    }

    public void setPlano(String plano) {
        this.plano = plano;
    }
}