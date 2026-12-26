package com.moneto.repository;

import com.moneto.entity.Goal;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface GoalRepository extends JpaRepository<Goal, Long> {

    Optional<Goal> findByIdAndUserId(Long id, Long userId);

    /** Trava a linha durante a operação, para dois depósitos ao mesmo tempo não se atropelarem. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT x FROM Goal x WHERE x.id = :id AND x.user.id = :userId")
    Optional<Goal> findForUpdate(@Param("id") Long id, @Param("userId") Long userId);

    List<Goal> findByUserId(Long userId);
}