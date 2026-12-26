package com.moneto.controller;

import com.moneto.dto.AuthRequest;
import com.moneto.dto.AuthResponse;
import com.moneto.dto.RegisterRequest;
import com.moneto.dto.ResendCodeRequest;
import com.moneto.dto.VerifyPhoneRequest;
import com.moneto.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Só recebe e devolve. As regras ficam no AuthService e os erros no GlobalExceptionHandler. */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody AuthRequest request) {
        return authService.login(request);
    }

    @PostMapping("/refresh")
    public AuthResponse refresh(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization
    ) {
        return authService.refresh(authorization);
    }

    @PostMapping("/verify-phone")
    public Map<String, String> verifyPhone(@Valid @RequestBody VerifyPhoneRequest request) {
        return Map.of("message", authService.verifyPhone(request));
    }

    @PostMapping("/resend-code")
    public Map<String, String> resendCode(@Valid @RequestBody ResendCodeRequest request) {
        return Map.of("message", authService.resendCode(request.telefone()));
    }
}
