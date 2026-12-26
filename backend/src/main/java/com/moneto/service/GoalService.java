package com.moneto.service;

import com.moneto.exception.BusinessException;
import com.moneto.exception.NotFoundException;
import com.moneto.dto.GoalDTO;
import com.moneto.entity.Goal;
import com.moneto.entity.User;
import com.moneto.repository.GoalRepository;
import com.moneto.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class GoalService {

    private final GoalRepository goalRepository;
    private final UserRepository userRepository;

    public GoalService(GoalRepository goalRepository, UserRepository userRepository) {
        this.goalRepository = goalRepository;
        this.userRepository = userRepository;
    }

    public List<GoalDTO> findAll(String email) {
        User user = getUser(email);

        return goalRepository.findByUserId(user.getId())
                .stream()
                .map(this::toDTO)
                .toList();
    }

    public GoalDTO create(String email, GoalDTO dto) {
        User user = getUser(email);

        Goal goal = new Goal();
        goal.setTitulo(dto.getTitulo());
        goal.setIcone(dto.getIcone());
        goal.setValorMeta(dto.getValorMeta());
        goal.setValorAtual(dto.getValorAtual());
        goal.setPrazo(dto.getPrazo());
        goal.setStatus(dto.getStatus());
        goal.setUser(user);

        return toDTO(goalRepository.save(goal));
    }

    public GoalDTO update(String email, Long id, GoalDTO dto) {
        User user = getUser(email);

        Goal goal = goalRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new NotFoundException("Meta não encontrada."));

        goal.setTitulo(dto.getTitulo());
        goal.setIcone(dto.getIcone());
        goal.setValorMeta(dto.getValorMeta());
        goal.setValorAtual(dto.getValorAtual());
        goal.setPrazo(dto.getPrazo());
        goal.setStatus(dto.getStatus());

        return toDTO(goalRepository.save(goal));
    }

    @Transactional
    public GoalDTO addValue(String email, Long id, BigDecimal valor) {
        User user = getUser(email);

        Goal goal = goalRepository.findForUpdate(id, user.getId())
                .orElseThrow(() -> new NotFoundException("Meta não encontrada."));

        if (valor == null || valor.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Valor inválido");
        }

        BigDecimal atual = goal.getValorAtual() != null ? goal.getValorAtual() : BigDecimal.ZERO;
        BigDecimal meta = goal.getValorMeta() != null ? goal.getValorMeta() : BigDecimal.ZERO;

        BigDecimal novoValor = atual.add(valor);

        if (meta.compareTo(BigDecimal.ZERO) > 0 && novoValor.compareTo(meta) >= 0) {
            novoValor = meta;
            goal.setStatus("concluida");
        }

        goal.setValorAtual(novoValor);

        return toDTO(goalRepository.save(goal));
    }

    public void delete(String email, Long id) {
        User user = getUser(email);

        Goal goal = goalRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new NotFoundException("Meta não encontrada."));

        goalRepository.delete(goal);
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new NotFoundException("Usuário não encontrado."));
    }

    private GoalDTO toDTO(Goal g) {
        GoalDTO dto = new GoalDTO();

        dto.setId(g.getId());
        dto.setTitulo(g.getTitulo());
        dto.setIcone(g.getIcone());
        dto.setValorMeta(g.getValorMeta());
        dto.setValorAtual(g.getValorAtual());
        dto.setPrazo(g.getPrazo());
        dto.setStatus(g.getStatus());

        return dto;
    }
}