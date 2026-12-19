package com.avenir.dto;

import com.avenir.entity.FixedDeposit;
import com.avenir.entity.Loan;
import java.math.BigDecimal;
import java.time.LocalDate;

/** What the app sees of fixed deposits, loans, rates and EMI quotes. */
public final class DepositResponses {

    private DepositResponses() {}

    public record Rate(int months, BigDecimal ratePercent) {}

    public record Deposit(Long depositId, Long accountId, String accountNumber, BigDecimal principal,
                          BigDecimal ratePercent, int months, LocalDate startDate, LocalDate maturityDate,
                          BigDecimal maturityAmount, String status, boolean matured, BigDecimal payoutAmount) {
        public static Deposit from(FixedDeposit d) {
            return new Deposit(d.getDepositId(), d.getAccount().getAccountId(),
                    d.getAccount().getAccountNumber(), d.getPrincipal(), d.getRatePercent(), d.getMonths(),
                    d.getStartDate(), d.getMaturityDate(), d.getMaturityAmount(), d.getStatus().name(),
                    d.isMatured(), d.getPayoutAmount());
        }
    }

    public record LoanView(Long loanId, String type, Long accountId, String accountNumber, BigDecimal principal,
                           BigDecimal ratePercent, int months, BigDecimal emi, int paidInstallments,
                           BigDecimal remaining, LocalDate startDate, String status) {
        public static LoanView from(Loan l) {
            BigDecimal remaining = l.getEmi().multiply(BigDecimal.valueOf(l.getMonths() - l.getPaidInstallments()));
            return new LoanView(l.getLoanId(), l.getType().name(), l.getAccount().getAccountId(), l.getAccount().getAccountNumber(),
                    l.getPrincipal(), l.getRatePercent(), l.getMonths(), l.getEmi(), l.getPaidInstallments(),
                    remaining, l.getStartDate(), l.getStatus().name());
        }
    }

    public record LoanTypeInfo(String type, String label, String description, BigDecimal ratePercent,
                               BigDecimal minAmount, BigDecimal maxAmount, int minMonths, int maxMonths) {}

    public record EmiQuote(String type, BigDecimal amount, int months, BigDecimal ratePercent, BigDecimal emi,
                           BigDecimal totalPayable, BigDecimal totalInterest) {}
}
