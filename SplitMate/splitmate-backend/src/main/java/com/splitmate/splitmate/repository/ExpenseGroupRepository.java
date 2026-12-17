package com.splitmate.splitmate.repository;

import com.splitmate.splitmate.entity.ExpenseGroup;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

// Database access for groups
public interface ExpenseGroupRepository extends JpaRepository<ExpenseGroup, Long> {

    // Locks the group's row, so two payments cannot run at the same moment
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select g from ExpenseGroup g where g.id = :id")
    Optional<ExpenseGroup> lockById(Long id);

    // Used when someone joins with a code
    Optional<ExpenseGroup> findByJoinCode(String joinCode);

    boolean existsByJoinCode(String joinCode);
}
