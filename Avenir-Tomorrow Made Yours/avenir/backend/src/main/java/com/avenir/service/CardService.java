package com.avenir.service;

import com.avenir.dto.CardPaymentRequest;
import com.avenir.dto.CardResponse;
import com.avenir.dto.CardSettingsRequest;
import com.avenir.dto.TransactionResponse;
import com.avenir.entity.Account;
import com.avenir.entity.BankTransaction;
import com.avenir.entity.Card;
import com.avenir.entity.Notification;
import com.avenir.repository.AccountRepository;
import com.avenir.repository.BankTransactionRepository;
import com.avenir.repository.CardRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Debit cards: view, freeze, change limits and make a (simulated) purchase. */
@Service
@Transactional(readOnly = true)
public class CardService {

    private final CardRepository cards;
    private final AccountRepository accounts;
    private final BankTransactionRepository transactions;
    private final LimitService limits;
    private final NotificationService notifier;

    public CardService(CardRepository cards, AccountRepository accounts,
                       BankTransactionRepository transactions, LimitService limits,
                       NotificationService notifier) {
        this.cards = cards;
        this.accounts = accounts;
        this.transactions = transactions;
        this.limits = limits;
        this.notifier = notifier;
    }

    /** Gives an account its card, unless it has one. Used for every new account. */
    @Transactional
    public void issueIfMissing(Account account) {
        if (!cards.existsByAccountAccountId(account.getAccountId())) {
            cards.save(new Card(account, newCardNumber()));
        }
    }

    public List<CardResponse> list(String email) {
        return cards.findByAccountCustomerEmailOrderByCardIdAsc(email).stream()
                .map(this::toResponse).toList();
    }

    @Transactional
    public CardResponse freeze(String email, Long cardId) {
        Card card = findOwned(email, cardId);
        card.setStatus(Card.Status.FROZEN);
        notifier.send(card.getAccount().getCustomer(), Notification.Type.CARD, "Card frozen",
                "Your card ending " + last4(card) + " is frozen. No payments will go through.");
        return toResponse(card);
    }

    @Transactional
    public CardResponse unfreeze(String email, Long cardId) {
        Card card = findOwned(email, cardId);
        card.setStatus(Card.Status.ACTIVE);
        notifier.send(card.getAccount().getCustomer(), Notification.Type.CARD, "Card unfrozen",
                "Your card ending " + last4(card) + " can be used again.");
        return toResponse(card);
    }

    @Transactional
    public CardResponse changeSettings(String email, Long cardId, CardSettingsRequest request) {
        Card card = findOwned(email, cardId);
        card.setOnlinePayments(request.onlinePayments());
        card.setDailyLimit(request.dailyLimit());
        return toResponse(card);
    }

    // A purchase with the card: debits the account like a withdrawal to a shop
    @Transactional
    public TransactionResponse pay(String email, Long cardId, CardPaymentRequest request) {
        Card card = findOwned(email, cardId);
        Long accountId = card.getAccount().getAccountId();
        // Lock the account, so two payments cannot spend the same money
        Account account = accounts.findByIdForUpdate(accountId).orElseThrow(this::notFound);

        if (card.getStatus() == Card.Status.FROZEN) {
            throw bad("This card is frozen. Unfreeze it to pay");
        }
        if (account.getStatus() != Account.Status.ACTIVE) {
            throw bad("This account is not active");
        }
        if (request.online() && !card.isOnlinePayments()) {
            throw bad("Online payments are switched off for this card");
        }
        BigDecimal spent = spentToday(accountId);
        if (spent.add(request.amount()).compareTo(card.getDailyLimit()) > 0) {
            throw bad("This is over the card's daily limit of " + card.getDailyLimit().toPlainString());
        }
        limits.checkDailyOutgoing(email, request.amount());
        if (account.getBalance().compareTo(request.amount()) < 0) {
            throw bad("Insufficient balance");
        }

        account.setBalance(account.getBalance().subtract(request.amount()));
        BankTransaction saved = transactions.save(new BankTransaction(accountId, null,
                request.amount(), request.merchant().trim(), BankTransaction.Kind.CARD_PAYMENT));
        notifier.send(account.getCustomer(), Notification.Type.DEBIT, "Card payment",
                request.amount().toPlainString() + " paid to " + request.merchant().trim()
                        + " with card ending " + last4(card));
        return TransactionResponse.from(saved, accountId, null);
    }

    private BigDecimal spentToday(Long accountId) {
        return transactions.sumCardSpentSince(accountId, LocalDate.now().atStartOfDay());
    }

    private CardResponse toResponse(Card card) {
        return CardResponse.from(card, spentToday(card.getAccount().getAccountId()));
    }

    private Card findOwned(String email, Long cardId) {
        return cards.findByCardIdAndAccountCustomerEmail(cardId, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Card not found"));
    }

    private String last4(Card card) {
        String n = card.getCardNumber();
        return n.substring(n.length() - 4);
    }

    // 16 digits starting with 4, not used by another card
    private String newCardNumber() {
        String number;
        do {
            number = "4" + String.format("%015d", ThreadLocalRandom.current().nextLong(1_000_000_000_000_000L));
        } while (cards.existsByCardNumber(number));
        return number;
    }

    private ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found");
    }
}
