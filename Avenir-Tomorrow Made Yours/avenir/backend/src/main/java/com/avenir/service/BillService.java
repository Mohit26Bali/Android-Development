package com.avenir.service;

import com.avenir.dto.BillDtos.Category;
import com.avenir.dto.BillDtos.Pay;
import com.avenir.dto.TransactionResponse;
import com.avenir.entity.Account;
import com.avenir.entity.BankTransaction;
import com.avenir.entity.Notification;
import com.avenir.repository.AccountRepository;
import com.avenir.repository.BankTransactionRepository;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Pays utility bills from an account. The companies are made up for the demonstration. */
@Service
@Transactional(readOnly = true)
public class BillService {

    // Insertion order is the order the app shows them in
    private static final Map<String, Category> CATEGORIES = new LinkedHashMap<>();

    static {
        add("ELECTRICITY", "Electricity", "Customer number", "Spark Power", "City Grid");
        add("WATER", "Water", "Connection number", "AquaCity", "Hydro Board");
        add("MOBILE", "Mobile recharge", "Phone number", "Zephyr Mobile", "Nova Telecom");
        add("INTERNET", "Internet", "Account number", "FiberLink", "SkyNet");
        add("TV", "TV and streaming", "Subscriber number", "StreamBox", "CableOne");
    }

    private static void add(String key, String label, String referenceLabel, String... providers) {
        CATEGORIES.put(key, new Category(key, label, referenceLabel, List.of(providers)));
    }

    private final AccountRepository accounts;
    private final BankTransactionRepository transactions;
    private final ReauthService reauth;
    private final LimitService limits;
    private final NotificationService notifier;

    public BillService(AccountRepository accounts, BankTransactionRepository transactions,
                       ReauthService reauth, LimitService limits, NotificationService notifier) {
        this.accounts = accounts;
        this.transactions = transactions;
        this.reauth = reauth;
        this.limits = limits;
        this.notifier = notifier;
    }

    public List<Category> categories() {
        return List.copyOf(CATEGORIES.values());
    }

    @Transactional
    public TransactionResponse pay(String email, Pay request) {
        Category category = CATEGORIES.get(request.category().trim().toUpperCase());
        if (category == null) throw bad("Unknown bill type");
        if (!category.providers().contains(request.provider())) {
            throw bad("Choose one of: " + String.join(", ", category.providers()));
        }

        Account account = accounts.findByIdForUpdate(request.accountId()).orElseThrow(this::notFound);
        if (!account.getCustomer().getEmail().equals(email)) throw notFound();
        reauth.verify(account.getCustomer(), request.password());
        if (account.getStatus() != Account.Status.ACTIVE) throw bad("This account is not active");
        limits.checkDailyOutgoing(email, request.amount());
        if (account.getBalance().compareTo(request.amount()) < 0) throw bad("Insufficient balance");

        account.setBalance(account.getBalance().subtract(request.amount()));
        String note = category.label() + " · " + request.provider() + " (" + request.reference() + ")";
        BankTransaction saved = transactions.save(new BankTransaction(account.getAccountId(), null,
                request.amount(), note, BankTransaction.Kind.BILL_PAYMENT));
        notifier.send(account.getCustomer(), Notification.Type.DEBIT, "Bill paid",
                request.amount().toPlainString() + " paid to " + request.provider() + " for " + category.label() + ".");
        return TransactionResponse.from(saved, account.getAccountId(), null);
    }

    private ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found");
    }
}
