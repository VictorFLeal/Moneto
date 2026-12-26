package com.moneto.service;

import com.moneto.dto.AuthRequest;
import com.moneto.dto.AuthResponse;
import com.moneto.dto.RegisterRequest;
import com.moneto.dto.VerifyPhoneRequest;
import com.moneto.entity.User;
import com.moneto.exception.BusinessException;
import com.moneto.repository.UserRepository;
import com.moneto.security.InputSanitizer;
import com.moneto.security.JwtUtil;
import com.moneto.util.PhoneUtils;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;

/** Cadastro, login, renovação de token e verificação de telefone. */
@Service
public class AuthService {

    private static final int MAX_LOGIN_ATTEMPTS = 5;
    private static final int LOCK_MINUTES = 15;
    private static final int MAX_CODE_ATTEMPTS = 5;
    private static final int CODE_MINUTES = 10;
    private static final int RESEND_COOLDOWN_SECONDS = 30;
    private static final String BEARER = "Bearer ";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final InputSanitizer sanitizer;
    private final WhatsAppService whatsAppService;
    private final PlanAccessService planAccessService;

    // SecureRandom porque Math.random() é previsível, e este código protege uma conta.
    private final SecureRandom random = new SecureRandom();
    private final String dummyHash;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtUtil jwtUtil,
            InputSanitizer sanitizer,
            WhatsAppService whatsAppService,
            PlanAccessService planAccessService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.sanitizer = sanitizer;
        this.whatsAppService = whatsAppService;
        this.planAccessService = planAccessService;
        this.dummyHash = passwordEncoder.encode("senha-que-ninguem-usa");
    }

    public AuthResponse register(RegisterRequest request) {
        String email = sanitizer.sanitizeEmail(request.getEmail());
        String telefone = PhoneUtils.normalize(request.getTelefone());

        if (!sanitizer.isValidEmail(email)) {
            throw new BusinessException("E-mail inválido.");
        }
        if (!PhoneUtils.isValid(telefone)) {
            throw new BusinessException("Telefone inválido. Use DDD e número.");
        }
        if (userRepository.existsByEmail(email)) {
            throw new BusinessException("E-mail já cadastrado.");
        }
        if (userRepository.existsByTelefone(telefone)) {
            throw new BusinessException("Telefone já cadastrado.");
        }

        User user = new User();
        user.setNome(sanitizer.sanitize(request.getNome()));
        user.setSobrenome(sanitizer.sanitize(request.getSobrenome()));
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setTelefone(telefone);
        user.setPerfil(request.getPerfil() != null ? request.getPerfil() : "individual");
        planAccessService.alterarPlano(user, request.getPlano());
        user.setTelefoneVerificado(false);

        String codigo = novoCodigo(user);
        userRepository.save(user);
        whatsAppService.sendVerificationCode(telefone, codigo);

        return toResponse(user);
    }

    public AuthResponse login(AuthRequest request) {
        Optional<User> found = userRepository.findByEmail(sanitizer.sanitizeEmail(request.getEmail()));

        if (found.isEmpty()) {
            // Gasta o mesmo tempo de uma senha errada, para não revelar quais e-mails existem.
            passwordEncoder.matches(request.getPassword(), dummyHash);
            throw new BadCredentialsException("Credenciais inválidas");
        }

        User user = found.get();

        if (user.isLocked()) {
            throw new BusinessException("Conta bloqueada por tentativas demais. Tente em alguns minutos.");
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            registrarFalha(user);
            throw new BadCredentialsException("Credenciais inválidas");
        }

        user.setFailedAttempts(0);
        user.setLockedUntil(null);
        user.setLastLogin(LocalDateTime.now());
        userRepository.save(user);

        return toResponse(user);
    }

    /** Troca um refresh token válido por um par novo. Um access token não é aceito aqui. */
    public AuthResponse refresh(String authorization) {
        if (authorization == null || !authorization.startsWith(BEARER)) {
            throw new BadCredentialsException("Token ausente");
        }

        return jwtUtil.readRefreshToken(authorization.substring(BEARER.length()))
                .flatMap(token -> userRepository.findByEmail(token.email())
                        .filter(user -> user.getTokenVersion() == token.version()))
                .map(this::toResponse)
                .orElseThrow(() -> new BadCredentialsException("Token inválido"));
    }

    public String verifyPhone(VerifyPhoneRequest request) {
        User user = userRepository.findByTelefone(PhoneUtils.normalize(request.getTelefone()))
                .filter(u -> u.getCodigoVerificacao() != null
                        && u.getCodigoExpiraEm() != null
                        && u.getCodigoExpiraEm().isAfter(LocalDateTime.now()))
                .orElseThrow(() -> new BusinessException("Código inválido ou expirado."));

        // Seis dígitos dão 1 milhão de opções. Sem limite, um robô acharia o código.
        if (user.getCodigoTentativas() >= MAX_CODE_ATTEMPTS) {
            throw new BusinessException("Muitas tentativas. Peça um novo código.");
        }

        if (!mesmoCodigo(user.getCodigoVerificacao(), request.getCodigo())) {
            user.setCodigoTentativas(user.getCodigoTentativas() + 1);
            userRepository.save(user);
            throw new BusinessException("Código inválido ou expirado.");
        }

        user.setTelefoneVerificado(true);
        user.setCodigoVerificacao(null);
        user.setCodigoExpiraEm(null);
        user.setCodigoTentativas(0);
        userRepository.save(user);

        return "Telefone verificado com sucesso.";
    }

    /** A resposta é sempre a mesma, para não revelar quais telefones têm conta. */
    public String resendCode(String telefone) {
        String normalized = PhoneUtils.normalize(telefone);

        userRepository.findByTelefone(normalized)
                .filter(user -> !Boolean.TRUE.equals(user.getTelefoneVerificado()))
                .filter(this::podeReenviar)
                .ifPresent(user -> {
                    String codigo = novoCodigo(user);
                    userRepository.save(user);
                    whatsAppService.sendVerificationCode(normalized, codigo);
                });

        return "Se o número estiver pendente de verificação, você receberá um novo código.";
    }

    private void registrarFalha(User user) {
        int attempts = (user.getFailedAttempts() == null ? 0 : user.getFailedAttempts()) + 1;

        if (attempts >= MAX_LOGIN_ATTEMPTS) {
            user.setLockedUntil(LocalDateTime.now().plusMinutes(LOCK_MINUTES));
            attempts = 0;
        }

        user.setFailedAttempts(attempts);
        userRepository.save(user);
    }

    private boolean podeReenviar(User user) {
        return user.getCodigoUltimoEnvio() == null
                || user.getCodigoUltimoEnvio().plusSeconds(RESEND_COOLDOWN_SECONDS).isBefore(LocalDateTime.now());
    }

    private String novoCodigo(User user) {
        String codigo = String.format("%06d", random.nextInt(1_000_000));
        LocalDateTime now = LocalDateTime.now();

        user.setCodigoVerificacao(codigo);
        user.setCodigoExpiraEm(now.plusMinutes(CODE_MINUTES));
        user.setCodigoUltimoEnvio(now);
        user.setCodigoTentativas(0);
        return codigo;
    }

    private boolean mesmoCodigo(String esperado, String recebido) {
        return MessageDigest.isEqual(
                esperado.getBytes(StandardCharsets.UTF_8),
                recebido.trim().getBytes(StandardCharsets.UTF_8)
        );
    }

    private AuthResponse toResponse(User user) {
        return new AuthResponse(
                jwtUtil.generateToken(user.getEmail(), user.getTokenVersion()),
                jwtUtil.generateRefreshToken(user.getEmail(), user.getTokenVersion()),
                user.getNome(),
                user.getEmail(),
                user.getPerfil(),
                user.getPlano()
        );
    }
}
