package com.moneto.dto;

import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.DecimalMax;
import java.math.BigDecimal;

public class DebtDTO {

    private Long id;
    @NotBlank(message = "Informe o nome da dívida.")
    @Size(max = 80, message = "Texto muito longo.")
    private String nome;
    @NotNull(message = "Informe o valor da dívida.")
    @Positive(message = "O valor precisa ser maior que zero.")
    @DecimalMax(value = "999999999.99", message = "Valor muito alto.")
    private BigDecimal valorTotal;
    @PositiveOrZero(message = "O valor não pode ser negativo.")
    @DecimalMax(value = "999999999.99", message = "Valor muito alto.")
    private BigDecimal valorPago;
    @PositiveOrZero(message = "O valor não pode ser negativo.")
    private Double taxaJuros;
    @PositiveOrZero(message = "O valor não pode ser negativo.")
    @DecimalMax(value = "999999999.99", message = "Valor muito alto.")
    private BigDecimal pagamentoMinimo;
    @Size(max = 30, message = "Texto muito longo.")
    private String vencimento;
    @Size(max = 20, message = "Texto muito longo.")
    private String status;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public BigDecimal getValorTotal() {
        return valorTotal;
    }

    public void setValorTotal(BigDecimal valorTotal) {
        this.valorTotal = valorTotal;
    }

    public BigDecimal getValorPago() {
        return valorPago;
    }

    public void setValorPago(BigDecimal valorPago) {
        this.valorPago = valorPago;
    }

    public Double getTaxaJuros() {
        return taxaJuros;
    }

    public void setTaxaJuros(Double taxaJuros) {
        this.taxaJuros = taxaJuros;
    }

    public BigDecimal getPagamentoMinimo() {
        return pagamentoMinimo;
    }

    public void setPagamentoMinimo(BigDecimal pagamentoMinimo) {
        this.pagamentoMinimo = pagamentoMinimo;
    }

    public String getVencimento() {
        return vencimento;
    }

    public void setVencimento(String vencimento) {
        this.vencimento = vencimento;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}