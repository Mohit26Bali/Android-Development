package com.avenir.repository;

import com.avenir.entity.BankTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/** Database access for transfer records. */
public interface BankTransactionRepository extends JpaRepository<BankTransaction, Long> {

    // History of one account: money sent (from) or received (to), newest first.
    // Pass the same account id for both arguments.
    List<BankTransaction> findByFromAccountIdOrToAccountIdOrderByTransactionDateDesc(
            Long fromAccountId, Long toAccountId);

    // Every transaction, for the admin
    List<BankTransaction> findAllByOrderByTransactionDateDesc();
}
