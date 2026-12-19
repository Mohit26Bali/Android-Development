package com.avenir.repository;

import com.avenir.entity.Account;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

/** Database access for bank accounts. */
public interface AccountRepository extends JpaRepository<Account, Long> {

    // All accounts of the logged-in customer (follows account -> customer -> email)
    List<Account> findByCustomerEmail(String email);

    // One account, only if it belongs to this customer (the ownership check)
    Optional<Account> findByAccountIdAndCustomerEmail(Long accountId, String email);

    // Finds the destination of a transfer. Returns only the id, so the account
    // itself is first read by the locking query below, with a fresh balance
    @Query("select a.accountId from Account a where a.accountNumber = :number")
    Optional<Long> findIdByAccountNumber(@Param("number") String accountNumber);

    Optional<Account> findByAccountNumber(String accountNumber);

    long countByStatus(Account.Status status);

    @Query("select coalesce(sum(a.balance), 0) from Account a")
    java.math.BigDecimal totalBalance();

    // Used to make sure a new account number is not taken
    boolean existsByAccountNumber(String accountNumber);

    // Reads an account and LOCKS its row until the transaction ends, so two
    // transfers at the same moment cannot both spend the same money
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Account a where a.accountId = :id")
    Optional<Account> findByIdForUpdate(@Param("id") Long id);
}
