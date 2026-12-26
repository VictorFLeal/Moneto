package com.moneto.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record UpcomingIncomeDTO(String descricao, BigDecimal valor, String categoria, LocalDate data) {
}
