package com.avenir.service;

import com.avenir.dto.TransferRequest;
import com.avenir.dto.TransferResponse;
import com.avenir.entity.Account;
import com.avenir.entity.BankTransaction;
import com.avenir.entity.Notification;
import com.avenir.repository.AccountRepository;
import com.avenir.repository.BankTransactionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Moves money between two accounts. */
@Service
public class TransferService {

    private final AccountRepository accounts;
    private final BankTransactionRepository transactions;
    private final ReauthService reauth;
    private final LimitService limits;
    private final NotificationService notifier;

    public TransferService(AccountRepository accounts,
                           BankTransactionRepository transactions,
                           ReauthService reauth, LimitService limits,
                           NotificationService notifier) {
        this.notifier = notifier;
        this.reauth = reauth;
        this.limits = limits;
        this.accounts = accounts;
        this.transactions = transactions;
    }

    /**
     * @Transactional: debit, credit and the record are saved together.
     * If anything fails, the database undoes all of them.
     */
    @Transactional
    public TransferResponse transfer(String email, TransferRequest request) {

        // 1. Find the destination
        Long fromId = request.fromAccountId();
        Long toId = accounts.findIdByAccountNumber(request.toAccountNumber().trim())
                .orElseThrow(() -> notFound("Destination account not found"));

        if (fromId.equals(toId)) {
            throw badRequest("Source and destination must be different");
        }

        // 2. Lock both accounts, always the lower id first. Otherwise two
        //    opposite transfers could wait for each other forever (deadlock)
        Account first = lock(Math.min(fromId, toId));
        Account second = lock(Math.max(fromId, toId));
        Account from = fromId < toId ? first : second;
        Account to = fromId < toId ? second : first;

        // 3. Check the rules
        if (!from.getCustomer().getEmail().equals(email)) {
            throw notFound("Source account not found"); // not yours
        }
        reauth.verify(from.getCustomer(), request.password());
        limits.checkDailyOutgoing(email, request.amount());
        if (from.getStatus() != Account.Status.ACTIVE
                || to.getStatus() != Account.Status.ACTIVE) {
            throw badRequest("Both accounts must be active");
        }
        // compareTo < 0 means the balance is smaller than the amount
        if (from.getBalance().compareTo(request.amount()) < 0) {
            throw badRequest("Insufficient balance");
        }

        // 4. Debit and credit. JPA saves changed entities when we commit
        from.setBalance(from.getBalance().subtract(request.amount()));
        to.setBalance(to.getBalance().add(request.amount()));

        // 5. Record the transfer
        BankTransaction saved = transactions.save(new BankTransaction(
                fromId, toId, request.amount(), request.description()));

        String amount = request.amount().toPlainString();
        notifier.send(from.getCustomer(), Notification.Type.DEBIT, "Money sent",
                amount + " sent to " + to.getAccountHolderName() + " (" + to.getAccountNumber() + ")");
        if (!to.getCustomer().getCustomerId().equals(from.getCustomer().getCustomerId())) {
            notifier.send(to.getCustomer(), Notification.Type.CREDIT, "Money received",
                    amount + " received from " + from.getAccountHolderName());
        }

        return new TransferResponse(saved.getTransactionId(), fromId, toId,
                saved.getAmount(), saved.getStatus().name(),
                "Fund transfer completed successfully");
    }

    // Reads the account and holds its row until the transaction ends
    private Account lock(Long accountId) {
        return accounts.findByIdForUpdate(accountId)
                .orElseThrow(() -> notFound("Source account not found"));
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
