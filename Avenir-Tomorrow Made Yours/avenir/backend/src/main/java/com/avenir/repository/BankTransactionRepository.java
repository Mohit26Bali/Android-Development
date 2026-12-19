package com.avenir.repository;

import com.avenir.entity.BankTransaction;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

/** Database access for transfer records. */
public interface BankTransactionRepository extends JpaRepository<BankTransaction, Long> {

    // History of one account: money sent (from) or received (to), newest first.
    // Pass the same account id for both arguments.
    List<BankTransaction> findByFromAccountIdOrToAccountIdOrderByTransactionDateDesc(
            Long fromAccountId, Long toAccountId);

    // Money sent or withdrawn from these accounts since a moment (the daily limit)
    @Query("select coalesce(sum(t.amount), 0) from BankTransaction t "
            + "where t.fromAccountId in :ids and t.transactionDate >= :since "
            + "and (t.kind is null or t.kind in (com.avenir.entity.BankTransaction.Kind.TRANSFER, "
            + "com.avenir.entity.BankTransaction.Kind.WITHDRAWAL, com.avenir.entity.BankTransaction.Kind.CARD_PAYMENT, "
            + "com.avenir.entity.BankTransaction.Kind.BILL_PAYMENT))")
    BigDecimal sumSentSince(@Param("ids") Collection<Long> ids,
                            @Param("since") LocalDateTime since);

    long countByTransactionDateGreaterThanEqual(LocalDateTime since);

    // Card purchases from one account since a moment (the card's daily limit)
    @Query("select coalesce(sum(t.amount), 0) from BankTransaction t "
            + "where t.fromAccountId = :accountId and t.kind = com.avenir.entity.BankTransaction.Kind.CARD_PAYMENT "
            + "and t.transactionDate >= :since")
    BigDecimal sumCardSpentSince(@Param("accountId") Long accountId,
                                 @Param("since") LocalDateTime since);

    // Every transaction from a set of accounts since a date, for the insights
    @Query("select t from BankTransaction t where (t.fromAccountId in :ids or t.toAccountId in :ids) "
            + "and t.transactionDate >= :since order by t.transactionDate desc")
    List<BankTransaction> findInvolving(@Param("ids") Collection<Long> ids,
                                        @Param("since") LocalDateTime since);

    // Every transaction, for the admin
    List<BankTransaction> findAllByOrderByTransactionDateDesc();
}
