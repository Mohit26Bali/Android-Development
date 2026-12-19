package com.avenir.repository;

import com.avenir.entity.SavingsGoal;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SavingsGoalRepository extends JpaRepository<SavingsGoal, Long> {

    List<SavingsGoal> findByCustomerEmailOrderByGoalIdDesc(String email);

    long countByCustomerEmail(String email);

    // Locks the row while money moves in or out, and checks ownership
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select g from SavingsGoal g where g.goalId = :id and g.customer.email = :email")
    Optional<SavingsGoal> findOwnedForUpdate(@Param("id") Long id, @Param("email") String email);
}
