package com.moneto.repository;

import com.moneto.entity.Debt;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface DebtRepository extends JpaRepository<Debt, Long> {

    Optional<Debt> findByIdAndUserId(Long id, Long userId);

    List<Debt> findByUserId(Long userId);
    List<Debt> findByUserIdAndStatus(Long userId, String status);
}