package com.avenir.service;

import com.avenir.dto.DepositRequests.ApplyLoan;
import com.avenir.dto.DepositRequests.PayInstallment;
import com.avenir.dto.DepositResponses.EmiQuote;
import com.avenir.dto.DepositResponses.LoanTypeInfo;
import com.avenir.dto.DepositResponses.LoanView;
import com.avenir.entity.Account;
import com.avenir.entity.BankTransaction;
import com.avenir.entity.Loan;
import com.avenir.entity.Notification;
import com.avenir.repository.AccountRepository;
import com.avenir.repository.BankTransactionRepository;
import com.avenir.repository.LoanRepository;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Loans of four kinds: a quote, an instant approval within limits, and installments. */
@Service
@Transactional(readOnly = true)
public class LoanService {

    static final BigDecimal MAX_TOTAL = new BigDecimal("500000.00"); // borrowed at one time

    /** What each kind of loan costs and allows. Home loans are cheapest and longest. */
    enum Kind {
        PERSONAL(Loan.Type.PERSONAL, "Personal loan", "For anything you need. Quick and simple.",
                "10.50", 1_000, 100_000, 3, 60),
        HOME(Loan.Type.HOME, "Home loan", "Buy, build or fix a home, with the longest time to pay.",
                "8.00", 20_000, 500_000, 12, 240),
        CAR(Loan.Type.CAR, "Car loan", "Drive away today and pay over up to 7 years.",
                "9.00", 5_000, 200_000, 12, 84),
        EDUCATION(Loan.Type.EDUCATION, "Education loan", "Fees and living costs, at our lowest rate.",
                "7.00", 1_000, 100_000, 12, 120);

        final Loan.Type type;
        final String label;
        final String description;
        final BigDecimal rate;
        final BigDecimal min;
        final BigDecimal max;
        final int minMonths;
        final int maxMonths;

        Kind(Loan.Type type, String label, String description, String rate,
             long min, long max, int minMonths, int maxMonths) {
            this.type = type;
            this.label = label;
            this.description = description;
            this.rate = new BigDecimal(rate);
            this.min = BigDecimal.valueOf(min);
            this.max = BigDecimal.valueOf(max);
            this.minMonths = minMonths;
            this.maxMonths = maxMonths;
        }

        static Kind of(String name) {
            if (name == null || name.isBlank()) return PERSONAL;
            return Arrays.stream(values()).filter(k -> k.name().equalsIgnoreCase(name.trim())).findFirst()
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Choose a loan type: personal, home, car or education"));
        }
    }

    private final LoanRepository loans;
    private final AccountRepository accounts;
    private final BankTransactionRepository transactions;
    private final ReauthService reauth;
    private final NotificationService notifier;

    public LoanService(LoanRepository loans, AccountRepository accounts,
                       BankTransactionRepository transactions, ReauthService reauth,
                       NotificationService notifier) {
        this.loans = loans;
        this.accounts = accounts;
        this.transactions = transactions;
        this.reauth = reauth;
        this.notifier = notifier;
    }

    public List<LoanTypeInfo> types() {
        return Arrays.stream(Kind.values()).map(k -> new LoanTypeInfo(k.name(), k.label, k.description,
                k.rate, k.min, k.max, k.minMonths, k.maxMonths)).toList();
    }

    public EmiQuote quote(String type, BigDecimal amount, int months) {
        Kind kind = Kind.of(type);
        checkTerms(kind, amount, months);
        BigDecimal emi = EmiCalculator.emi(amount, kind.rate, months);
        BigDecimal total = EmiCalculator.totalPayable(emi, months);
        return new EmiQuote(kind.name(), amount, months, kind.rate, emi, total, total.subtract(amount));
    }

    public List<LoanView> list(String email) {
        return loans.findByAccountCustomerEmailOrderByLoanIdDesc(email).stream().map(LoanView::from).toList();
    }

    @Transactional
    public LoanView apply(String email, ApplyLoan request) {
        Kind kind = Kind.of(request.type());
        checkTerms(kind, request.amount(), request.months());
        Account account = accounts.findByIdForUpdate(request.accountId()).orElseThrow(this::notFound);
        if (!account.getCustomer().getEmail().equals(email)) throw notFound();
        if (account.getStatus() != Account.Status.ACTIVE) throw bad("This account is not active");

        BigDecimal borrowed = loans.activePrincipal(email);
        if (borrowed.add(request.amount()).compareTo(MAX_TOTAL) > 0) {
            throw bad("You can borrow at most " + MAX_TOTAL.toPlainString() + " at one time. You owe on "
                    + borrowed.toPlainString() + " now");
        }

        Loan loan = loans.save(new Loan(account, kind.type, request.amount(), kind.rate, request.months(),
                EmiCalculator.emi(request.amount(), kind.rate, request.months())));
        account.setBalance(account.getBalance().add(request.amount()));
        transactions.save(new BankTransaction(null, account.getAccountId(), request.amount(),
                kind.label + " paid out", BankTransaction.Kind.LOAN_DISBURSAL));
        notifier.send(account.getCustomer(), Notification.Type.CREDIT, kind.label + " approved",
                request.amount().toPlainString() + " added to " + account.getAccountNumber()
                        + ". Your installment is " + loan.getEmi().toPlainString() + " a month.");
        return LoanView.from(loan);
    }

    @Transactional
    public LoanView payInstallment(String email, Long loanId, PayInstallment request) {
        Loan loan = loans.findOwnedForUpdate(loanId, email).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Loan not found"));
        if (loan.getStatus() == Loan.Status.CLOSED) throw bad("This loan is already paid off");

        Account account = accounts.findByIdForUpdate(loan.getAccount().getAccountId()).orElseThrow(this::notFound);
        reauth.verify(account.getCustomer(), request.password());
        if (account.getStatus() != Account.Status.ACTIVE) throw bad("This account is not active");
        if (account.getBalance().compareTo(loan.getEmi()) < 0) throw bad("Insufficient balance");

        account.setBalance(account.getBalance().subtract(loan.getEmi()));
        loan.installmentPaid();
        transactions.save(new BankTransaction(account.getAccountId(), null, loan.getEmi(),
                "Loan installment " + loan.getPaidInstallments() + " of " + loan.getMonths(),
                BankTransaction.Kind.LOAN_PAYMENT));
        notifier.send(account.getCustomer(), Notification.Type.DEBIT,
                loan.getStatus() == Loan.Status.CLOSED ? "Loan paid off" : "Installment paid",
                loan.getEmi().toPlainString() + " paid (" + loan.getPaidInstallments() + " of "
                        + loan.getMonths() + ").");
        return LoanView.from(loan);
    }

    private void checkTerms(Kind kind, BigDecimal amount, int months) {
        if (months < kind.minMonths || months > kind.maxMonths) {
            throw bad("A " + kind.label.toLowerCase() + " runs for " + kind.minMonths + " to "
                    + kind.maxMonths + " months");
        }
        if (amount.compareTo(kind.min) < 0 || amount.compareTo(kind.max) > 0) {
            throw bad("A " + kind.label.toLowerCase() + " is between " + kind.min.toPlainString()
                    + ".00 and " + kind.max.toPlainString() + ".00");
        }
    }

    private ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found");
    }
}
