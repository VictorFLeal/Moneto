package com.moneto.repository;

import com.moneto.entity.BusinessEntry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BusinessEntryRepository extends JpaRepository<BusinessEntry, Long> {

    Optional<BusinessEntry> findByIdAndUserId(Long id, Long userId);

    List<BusinessEntry> findByUserIdOrderByDataDesc(Long userId);
}