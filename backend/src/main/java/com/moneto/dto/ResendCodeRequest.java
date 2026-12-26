package com.moneto.dto;

import jakarta.validation.constraints.NotBlank;

public record ResendCodeRequest(@NotBlank(message = "Informe o telefone.") String telefone) {
}
