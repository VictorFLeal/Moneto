package com.moneto.dto;

import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.DecimalMax;
import java.math.BigDecimal;

public class ReserveDTO {

    private Long id;
    @NotBlank(message = "Informe o nome da reserva.")
    @Size(max = 80, message = "Texto muito longo.")
    private String nome;
    @Size(max = 60, message = "Texto muito longo.")
    private String categoria;
    @PositiveOrZero(message = "O valor não pode ser negativo.")
    @DecimalMax(value = "999999999.99", message = "Valor muito alto.")
    private BigDecimal valorAtual;
    @PositiveOrZero(message = "O valor não pode ser negativo.")
    @DecimalMax(value = "999999999.99", message = "Valor muito alto.")
    private BigDecimal meta;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }

    public String getCategoria() { return categoria; }
    public void setCategoria(String categoria) { this.categoria = categoria; }

    public BigDecimal getValorAtual() { return valorAtual; }
    public void setValorAtual(BigDecimal valorAtual) { this.valorAtual = valorAtual; }

    public BigDecimal getMeta() { return meta; }
    public void setMeta(BigDecimal meta) { this.meta = meta; }
}