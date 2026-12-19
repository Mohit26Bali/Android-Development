package com.avenir.service;

import com.avenir.dto.DepositRequests.OpenDeposit;
import com.avenir.dto.DepositResponses.Deposit;
import com.avenir.dto.DepositResponses.Rate;
import com.avenir.entity.Account;
import com.avenir.entity.BankTransaction;
import com.avenir.entity.FixedDeposit;
import com.avenir.entity.Notification;
import com.avenir.repository.AccountRepository;
import com.avenir.repository.BankTransactionRepository;
import com.avenir.repository.FixedDepositRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Fixed deposits: lock money for a term, get it back with interest at maturity. */
@Service
@Transactional(readOnly = true)
public class DepositService {

    // Longer terms pay more
    static final Map<Integer, BigDecimal> RATES = Map.of(
            6, new BigDecimal("5.50"), 12, new BigDecimal("6.50"),
            24, new BigDecimal("7.00"), 36, new BigDecimal("7.50"));

    private final FixedDepositRepository deposits;
    private final AccountRepository accounts;
    private final BankTransactionRepository transactions;
    private final ReauthService reauth;
    private final NotificationService notifier;

    public DepositService(FixedDepositRepository deposits, AccountRepository accounts,
                          BankTransactionRepository transactions, ReauthService reauth,
                          NotificationService notifier) {
        this.deposits = deposits;
        this.accounts = accounts;
        this.transactions = transactions;
        this.reauth = reauth;
        this.notifier = notifier;
    }

    public List<Rate> rates() {
        return RATES.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(e -> new Rate(e.getKey(), e.getValue())).toList();
    }

    public List<Deposit> list(String email) {
        return deposits.findByAccountCustomerEmailOrderByDepositIdDesc(email).stream()
                .map(Deposit::from).toList();
    }

    @Transactional
    public Deposit open(String email, OpenDeposit request) {
        BigDecimal rate = RATES.get(request.months());
        if (rate == null) {
            throw bad("Choose a term of 6, 12, 24 or 36 months");
        }
        Account account = accounts.findByIdForUpdate(request.accountId()).orElseThrow(this::notFound);
        if (!account.getCustomer().getEmail().equals(email)) throw notFound();
        reauth.verify(account.getCustomer(), request.password());
        if (account.getStatus() != Account.Status.ACTIVE) throw bad("This account is not active");
        if (account.getBalance().compareTo(request.amount()) < 0) throw bad("Insufficient balance");

        account.setBalance(account.getBalance().subtract(request.amount()));
        FixedDeposit deposit = deposits.save(new FixedDeposit(account, request.amount(), rate,
                request.months(), EmiCalculator.maturityAmount(request.amount(), rate, request.months())));
        transactions.save(new BankTransaction(account.getAccountId(), null, request.amount(),
                "Fixed deposit " + request.months() + " months", BankTransaction.Kind.FD_BOOKING));
        notifier.send(account.getCustomer(), Notification.Type.INFO, "Fixed deposit opened",
                request.amount().toPlainString() + " locked for " + request.months()
                        + " months. It matures on " + deposit.getMaturityDate() + ".");
        return Deposit.from(deposit);
    }

    // At maturity: the principal and the interest. Earlier: the principal only
    @Transactional
    public Deposit close(String email, Long depositId) {
        FixedDeposit deposit = deposits.findOwnedForUpdate(depositId, email).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Deposit not found"));
        if (deposit.getStatus() == FixedDeposit.Status.CLOSED) throw bad("This deposit is already closed");

        Account account = accounts.findByIdForUpdate(deposit.getAccount().getAccountId())
                .orElseThrow(this::notFound);
        BigDecimal payout = deposit.isMatured() ? deposit.getMaturityAmount() : deposit.getPrincipal();

        account.setBalance(account.getBalance().add(payout));
        deposit.close(payout);
        transactions.save(new BankTransaction(null, account.getAccountId(), payout,
                deposit.isMatured() ? "Fixed deposit matured" : "Fixed deposit closed early",
                BankTransaction.Kind.FD_PAYOUT));
        notifier.send(account.getCustomer(), Notification.Type.CREDIT, "Fixed deposit paid out",
                payout.toPlainString() + " returned to " + account.getAccountNumber()
                        + (deposit.isMatured() ? "." : " (closed early, so no interest)."));
        return Deposit.from(deposit);
    }

    private ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found");
    }
}
