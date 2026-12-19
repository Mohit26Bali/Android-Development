package com.avenir.repository;

import com.avenir.entity.Beneficiary;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** Database access for saved payees. */
public interface BeneficiaryRepository extends JpaRepository<Beneficiary, Long> {

    List<Beneficiary> findByCustomerEmailOrderByNicknameAsc(String email);

    // The ownership check: a payee is found only for the customer who saved it
    Optional<Beneficiary> findByBeneficiaryIdAndCustomerEmail(Long id, String email);

    boolean existsByCustomerEmailAndAccountNumber(String email, String accountNumber);
}
