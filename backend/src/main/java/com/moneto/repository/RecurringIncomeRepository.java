package com.moneto.repository;

import com.moneto.entity.RecurringIncome;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RecurringIncomeRepository extends JpaRepository<RecurringIncome, Long> {

    Optional<RecurringIncome> findByIdAndUserId(Long id, Long userId);

    List<RecurringIncome> findByUserIdOrderByIdDesc(Long userId);

    List<RecurringIncome> findByUserIdAndAtivoTrue(Long userId);
}