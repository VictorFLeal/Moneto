package com.moneto.dto;

import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.DecimalMax;
import java.math.BigDecimal;
import java.time.LocalDate;

public class GoalDTO {

    private Long id;
    @NotBlank(message = "Informe o nome da meta.")
    @Size(max = 80, message = "Texto muito longo.")
    private String titulo;
    private String icone;
    @NotNull(message = "Informe o valor da meta.")
    @Positive(message = "O valor precisa ser maior que zero.")
    @DecimalMax(value = "999999999.99", message = "Valor muito alto.")
    private BigDecimal valorMeta;
    @PositiveOrZero(message = "O valor não pode ser negativo.")
    @DecimalMax(value = "999999999.99", message = "Valor muito alto.")
    private BigDecimal valorAtual;
    private LocalDate prazo;
    @Size(max = 20, message = "Texto muito longo.")
    private String status;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitulo() {
        return titulo;
    }

    public void setTitulo(String titulo) {
        this.titulo = titulo;
    }

    public String getIcone() {
        return icone;
    }

    public void setIcone(String icone) {
        this.icone = icone;
    }

    public BigDecimal getValorMeta() {
        return valorMeta;
    }

    public void setValorMeta(BigDecimal valorMeta) {
        this.valorMeta = valorMeta;
    }

    public BigDecimal getValorAtual() {
        return valorAtual;
    }

    public void setValorAtual(BigDecimal valorAtual) {
        this.valorAtual = valorAtual;
    }

    public LocalDate getPrazo() {
        return prazo;
    }

    public void setPrazo(LocalDate prazo) {
        this.prazo = prazo;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}