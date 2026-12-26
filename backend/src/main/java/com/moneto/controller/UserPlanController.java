package com.moneto.controller;

import com.moneto.exception.NotFoundException;
import com.moneto.dto.UpdatePlanRequest;
import com.moneto.entity.User;
import com.moneto.repository.UserRepository;
import com.moneto.service.PlanAccessService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/user")
public class UserPlanController {

    private final UserRepository userRepository;
    private final PlanAccessService planAccessService;

    public UserPlanController(UserRepository userRepository, PlanAccessService planAccessService) {
        this.userRepository = userRepository;
        this.planAccessService = planAccessService;
    }

    @PutMapping("/plan")
    public ResponseEntity<?> updatePlan(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestBody UpdatePlanRequest request
    ) {
        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new NotFoundException("Usuário não encontrado."));

        planAccessService.alterarPlano(user, request.getPlano());
        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "message", "Plano atualizado com sucesso.",
                "plano", user.getPlano()
        ));
    }
}