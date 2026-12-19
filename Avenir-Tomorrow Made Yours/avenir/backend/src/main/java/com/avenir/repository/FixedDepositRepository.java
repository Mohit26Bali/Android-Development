package com.avenir.repository;

import com.avenir.entity.FixedDeposit;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FixedDepositRepository extends JpaRepository<FixedDeposit, Long> {

    List<FixedDeposit> findByAccountCustomerEmailOrderByDepositIdDesc(String email);

    // Locks the row, so a deposit cannot be closed (and paid out) twice at once
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from FixedDeposit d where d.depositId = :id and d.account.customer.email = :email")
    Optional<FixedDeposit> findOwnedForUpdate(@Param("id") Long id, @Param("email") String email);
}
