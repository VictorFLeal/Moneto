package com.moneto.dto;

import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.DecimalMax;
import java.math.BigDecimal;
import java.time.LocalDate;

public class BusinessEntryDTO {

    private Long id;
    @NotBlank(message = "Informe a descrição.")
    @Size(max = 120, message = "Texto muito longo.")
    private String descricao;
    @NotNull(message = "Informe o tipo.")
    @Pattern(regexp = "(?i)RECEITA|DESPESA|IMPOSTO", message = "Tipo inválido.")
    private String tipo;
    @Size(max = 60, message = "Texto muito longo.")
    private String categoria;
    @NotNull(message = "Informe o valor.")
    @Positive(message = "O valor precisa ser maior que zero.")
    @DecimalMax(value = "999999999.99", message = "Valor muito alto.")
    private BigDecimal valor;
    private LocalDate data;
    private LocalDate vencimento;
    @Size(max = 20, message = "Texto muito longo.")
    private String status;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getDescricao() { return descricao; }
    public void setDescricao(String descricao) { this.descricao = descricao; }

    public String getTipo() { return tipo; }
    public void setTipo(String tipo) { this.tipo = tipo; }

    public String getCategoria() { return categoria; }
    public void setCategoria(String categoria) { this.categoria = categoria; }

    public BigDecimal getValor() { return valor; }
    public void setValor(BigDecimal valor) { this.valor = valor; }

    public LocalDate getData() { return data; }
    public void setData(LocalDate data) { this.data = data; }

    public LocalDate getVencimento() { return vencimento; }
    public void setVencimento(LocalDate vencimento) { this.vencimento = vencimento; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}