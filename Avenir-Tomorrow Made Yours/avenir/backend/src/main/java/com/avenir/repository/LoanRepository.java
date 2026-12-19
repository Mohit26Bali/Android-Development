package com.avenir.repository;

import com.avenir.entity.Loan;
import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LoanRepository extends JpaRepository<Loan, Long> {

    List<Loan> findByAccountCustomerEmailOrderByLoanIdDesc(String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select l from Loan l where l.loanId = :id and l.account.customer.email = :email")
    Optional<Loan> findOwnedForUpdate(@Param("id") Long id, @Param("email") String email);

    // Money still borrowed, to keep the total within the limit
    @Query("select coalesce(sum(l.principal), 0) from Loan l "
            + "where l.account.customer.email = :email and l.status = com.avenir.entity.Loan.Status.ACTIVE")
    BigDecimal activePrincipal(@Param("email") String email);
}
