package com.moneto.service;

import com.moneto.dto.AuthRequest;
import com.moneto.dto.VerifyPhoneRequest;
import com.moneto.entity.User;
import com.moneto.exception.BusinessException;
import com.moneto.repository.UserRepository;
import com.moneto.security.InputSanitizer;
import com.moneto.security.JwtUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Testa só as regras do serviço. O banco e o WhatsApp são substituídos por mocks. */
@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    private static final String TELEFONE = "5567999990000";

    @Mock UserRepository userRepository;
    @Mock WhatsAppService whatsAppService;
    @Mock PlanAccessService planAccessService;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private AuthService service;
    private User user;

    @BeforeEach
    void setUp() {
        JwtUtil jwt = new JwtUtil("um-segredo-de-teste-com-mais-de-32-caracteres", 60_000, 120_000);
        service = new AuthService(userRepository, encoder, jwt, new InputSanitizer(), whatsAppService, planAccessService);

        user = new User();
        user.setNome("Ana");
        user.setEmail("ana@teste.com");
        user.setTelefone(TELEFONE);
        user.setPassword(encoder.encode("senha-certa"));
    }

    @Test
    void bloqueiaAContaDepoisDeCincoErros() {
        when(userRepository.findByEmail("ana@teste.com")).thenReturn(Optional.of(user));

        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> service.login(login("errada"))).isInstanceOf(BadCredentialsException.class);
        }

        assertThat(user.isLocked()).isTrue();
        assertThatThrownBy(() -> service.login(login("senha-certa"))).isInstanceOf(BusinessException.class);
    }

    @Test
    void loginCertoZeraAsTentativas() {
        user.setFailedAttempts(3);
        when(userRepository.findByEmail("ana@teste.com")).thenReturn(Optional.of(user));

        assertThat(service.login(login("senha-certa")).getToken()).isNotBlank();
        assertThat(user.getFailedAttempts()).isZero();
    }

    @Test
    void limitaTentativasDoCodigoDeVerificacao() {
        user.setCodigoVerificacao("123456");
        user.setCodigoExpiraEm(LocalDateTime.now().plusMinutes(5));
        when(userRepository.findByTelefone(TELEFONE)).thenReturn(Optional.of(user));

        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> service.verifyPhone(codigo("000000"))).isInstanceOf(BusinessException.class);
        }

        // Mesmo o código certo é recusado depois do limite.
        assertThatThrownBy(() -> service.verifyPhone(codigo("123456"))).hasMessageContaining("Muitas tentativas");
        assertThat(user.getTelefoneVerificado()).isFalse();
    }

    @Test
    void reenvioNaoRevelaSeOTelefoneExiste() {
        when(userRepository.findByTelefone(TELEFONE)).thenReturn(Optional.empty());

        assertThat(service.resendCode(TELEFONE)).startsWith("Se o número");
        verify(whatsAppService, never()).sendVerificationCode(any(), any());
    }

    private AuthRequest login(String password) {
        AuthRequest request = new AuthRequest();
        request.setEmail("ana@teste.com");
        request.setPassword(password);
        return request;
    }

    private VerifyPhoneRequest codigo(String codigo) {
        VerifyPhoneRequest request = new VerifyPhoneRequest();
        request.setTelefone(TELEFONE);
        request.setCodigo(codigo);
        return request;
    }
}
