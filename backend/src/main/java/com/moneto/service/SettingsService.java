package com.moneto.service;

import com.moneto.exception.BusinessException;
import com.moneto.exception.NotFoundException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.moneto.entity.User;
import com.moneto.repository.UserRepository;
import com.moneto.security.InputSanitizer;
import com.moneto.util.PhoneUtils;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class SettingsService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;
    private final PlanAccessService planAccessService;
    private final InputSanitizer sanitizer;

    public SettingsService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            ObjectMapper objectMapper,
            PlanAccessService planAccessService,
            InputSanitizer sanitizer
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.objectMapper = objectMapper;
        this.planAccessService = planAccessService;
        this.sanitizer = sanitizer;
    }

    public Map<String, Object> getSettings(String email) {
        User user = getUser(email);

        Map<String, Object> settings = new LinkedHashMap<>();

        settings.put("nome", user.getNome());
        settings.put("sobrenome", user.getSobrenome());
        settings.put("email", user.getEmail());
        settings.put("telefone", user.getTelefone());
        settings.put("telefoneVerificado", Boolean.TRUE.equals(user.getTelefoneVerificado()));
        settings.put("perfil", user.getPerfil());
        settings.put("plano", user.getPlano());
        settings.put("orcamentos", getOrcamentos(user));
        settings.put("notificacoes", getNotificacoes(user));

        return settings;
    }

    public Map<String, Object> updateSettings(String email, Map<String, Object> body) {
        User user = getUser(email);

        if (body.get("nome") != null) {
            user.setNome(texto(body, "nome"));
        }

        if (body.get("sobrenome") != null) {
            user.setSobrenome(texto(body, "sobrenome"));
        }

        if (body.get("telefone") != null) {
            alterarTelefone(user, String.valueOf(body.get("telefone")));
        }

        if (body.get("perfil") != null) {
            user.setPerfil(texto(body, "perfil"));
        }

        if (body.get("plano") != null) {
            planAccessService.alterarPlano(user, String.valueOf(body.get("plano")));
        }

        if (body.get("orcamentos") instanceof Map<?, ?> orcamentos) {
            user.setOrcamentosJson(toJson(orcamentos));
        }

        if (body.get("notificacoes") instanceof Map<?, ?> notificacoes) {
            user.setNotificacoesJson(toJson(notificacoes));
        }

        String senhaAtual = body.get("senhaAtual") != null ? String.valueOf(body.get("senhaAtual")) : null;
        String novaSenha = body.get("novaSenha") != null ? String.valueOf(body.get("novaSenha")) : null;

        if (senhaAtual != null && novaSenha != null && !novaSenha.isBlank()) {
            if (!passwordEncoder.matches(senhaAtual, user.getPassword())) {
                throw new BusinessException("Senha atual incorreta.");
            }

            if (novaSenha.length() < 8 || novaSenha.length() > 72) {
                throw new BusinessException("A nova senha deve ter de 8 a 72 caracteres.");
            }

            user.setPassword(passwordEncoder.encode(novaSenha));
            user.invalidateTokens();
        }

        userRepository.save(user);

        return getSettings(email);
    }

    /** Número novo precisa ser verificado de novo; senão daria para assumir o WhatsApp de outra pessoa. */
    private void alterarTelefone(User user, String telefone) {
        String normalized = PhoneUtils.normalize(telefone);

        if (normalized.equals(user.getTelefone())) {
            return;
        }
        if (!PhoneUtils.isValid(normalized)) {
            throw new BusinessException("Telefone inválido. Use DDD e número.");
        }
        if (userRepository.existsByTelefone(normalized)) {
            throw new BusinessException("Telefone já cadastrado.");
        }

        user.setTelefone(normalized);
        user.setTelefoneVerificado(false);
        user.setCodigoVerificacao(null);
    }

    private String texto(Map<String, Object> body, String campo) {
        String valor = sanitizer.sanitize(String.valueOf(body.get(campo)));

        if (valor.isBlank() || valor.length() > 60) {
            throw new BusinessException("Campo inválido: " + campo + ".");
        }
        return valor;
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new NotFoundException("Usuário não encontrado."));
    }

    private Map<String, Integer> getOrcamentos(User user) {
        if (user.getOrcamentosJson() == null || user.getOrcamentosJson().isBlank()) {
            return defaultOrcamentos();
        }

        try {
            return objectMapper.readValue(
                    user.getOrcamentosJson(),
                    new TypeReference<Map<String, Integer>>() {}
            );
        } catch (Exception e) {
            return defaultOrcamentos();
        }
    }

    private Map<String, Boolean> getNotificacoes(User user) {
        if (user.getNotificacoesJson() == null || user.getNotificacoesJson().isBlank()) {
            return defaultNotificacoes();
        }

        try {
            return objectMapper.readValue(
                    user.getNotificacoesJson(),
                    new TypeReference<Map<String, Boolean>>() {}
            );
        } catch (Exception e) {
            return defaultNotificacoes();
        }
    }

    private Map<String, Integer> defaultOrcamentos() {
        Map<String, Integer> orcamentos = new LinkedHashMap<>();
        orcamentos.put("Alimentação", 800);
        orcamentos.put("Transporte", 400);
        orcamentos.put("Moradia", 1200);
        orcamentos.put("Saúde", 300);
        orcamentos.put("Educação", 300);
        orcamentos.put("Lazer", 500);
        orcamentos.put("Outros", 300);
        return orcamentos;
    }

    private Map<String, Boolean> defaultNotificacoes() {
        Map<String, Boolean> notificacoes = new LinkedHashMap<>();
        notificacoes.put("app", true);
        notificacoes.put("whatsapp", true);
        notificacoes.put("alertasOrcamento", true);
        notificacoes.put("relatorioSemanal", false);
        return notificacoes;
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            throw new BusinessException("Erro ao salvar configurações.");
        }
    }
}