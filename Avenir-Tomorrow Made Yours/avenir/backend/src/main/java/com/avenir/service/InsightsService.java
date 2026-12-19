package com.avenir.service;

import com.avenir.dto.InsightsResponse;
import com.avenir.dto.InsightsResponse.Month;
import com.avenir.dto.InsightsResponse.Slice;
import com.avenir.entity.Account;
import com.avenir.entity.BankTransaction;
import com.avenir.repository.AccountRepository;
import com.avenir.repository.BankTransactionRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Totals over the last six months. Read only: nothing here changes any data. */
@Service
@Transactional(readOnly = true)
public class InsightsService {

    private static final int MONTHS = 6;

    private final AccountRepository accounts;
    private final BankTransactionRepository transactions;

    public InsightsService(AccountRepository accounts, BankTransactionRepository transactions) {
        this.accounts = accounts;
        this.transactions = transactions;
    }

    public InsightsResponse get(String email) {
        YearMonth current = YearMonth.now();
        YearMonth first = current.minusMonths(MONTHS - 1);

        // One bucket per month, even for months with nothing in them
        Map<YearMonth, BigDecimal[]> buckets = new LinkedHashMap<>();
        for (int i = 0; i < MONTHS; i++) {
            buckets.put(first.plusMonths(i), new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
        }

        List<Account> mine = accounts.findByCustomerEmail(email);
        Set<Long> myIds = new HashSet<>();
        mine.forEach(a -> myIds.add(a.getAccountId()));

        Map<String, BigDecimal> byKind = new LinkedHashMap<>();
        Map<String, BigDecimal> byRecipient = new HashMap<>();

        if (!myIds.isEmpty()) {
            List<BankTransaction> rows = transactions.findInvolving(myIds, first.atDay(1).atStartOfDay());

            // Names of the accounts that received money, looked up in one go
            Set<Long> receiverIds = new HashSet<>();
            rows.forEach(t -> { if (t.getToAccountId() != null) receiverIds.add(t.getToAccountId()); });
            Map<Long, String> names = new HashMap<>();
            accounts.findAllById(receiverIds).forEach(a -> names.put(a.getAccountId(), a.getAccountHolderName()));

            for (BankTransaction t : rows) {
                boolean out = t.getFromAccountId() != null && myIds.contains(t.getFromAccountId());
                boolean in = t.getToAccountId() != null && myIds.contains(t.getToAccountId());
                if (out && in) continue; // between your own accounts: not income or spending
                // Locking money in a deposit, or borrowing it, is not income or spending
                if (t.getKind() == BankTransaction.Kind.FD_BOOKING || t.getKind() == BankTransaction.Kind.FD_PAYOUT
                        || t.getKind() == BankTransaction.Kind.LOAN_DISBURSAL
                        || t.getKind() == BankTransaction.Kind.GOAL_DEPOSIT
                        || t.getKind() == BankTransaction.Kind.GOAL_WITHDRAWAL) continue;

                BigDecimal[] bucket = buckets.get(YearMonth.from(t.getTransactionDate()));
                if (bucket == null) continue;

                if (in) {
                    bucket[0] = bucket[0].add(t.getAmount());
                } else if (out) {
                    bucket[1] = bucket[1].add(t.getAmount());
                    byKind.merge(kindLabel(t.getKind()), t.getAmount(), BigDecimal::add);

                    String who = switch (t.getKind()) {
                        case TRANSFER -> names.getOrDefault(t.getToAccountId(), "Unknown");
                        case CARD_PAYMENT, BILL_PAYMENT -> t.getDescription();
                        default -> null; // cash has no recipient
                    };
                    if (who != null) byRecipient.merge(who, t.getAmount(), BigDecimal::add);
                }
            }
        }

        List<Month> months = new ArrayList<>();
        buckets.forEach((ym, v) -> months.add(new Month(ym.toString(), v[0], v[1])));
        BigDecimal[] now = buckets.get(current);

        List<Slice> breakdown = byKind.entrySet().stream()
                .map(e -> new Slice(e.getKey(), e.getValue())).toList();
        List<Slice> top = byRecipient.entrySet().stream()
                .sorted(Map.Entry.<String, BigDecimal>comparingByValue().reversed())
                .limit(5).map(e -> new Slice(e.getKey(), e.getValue())).toList();

        return new InsightsResponse(months, now[0], now[1], breakdown, top);
    }

    private String kindLabel(BankTransaction.Kind kind) {
        return switch (kind) {
            case TRANSFER -> "Transfers";
            case CARD_PAYMENT -> "Card payments";
            case WITHDRAWAL -> "Cash withdrawals";
            case DEPOSIT -> "Deposits";
            case LOAN_PAYMENT -> "Loan installments";
            case BILL_PAYMENT -> "Bills";
            default -> "Other";
        };
    }
}
