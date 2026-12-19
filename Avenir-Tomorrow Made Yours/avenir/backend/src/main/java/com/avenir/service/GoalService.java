package com.avenir.service;

import com.avenir.dto.GoalDtos.Create;
import com.avenir.dto.GoalDtos.Move;
import com.avenir.dto.GoalDtos.View;
import com.avenir.entity.Account;
import com.avenir.entity.BankTransaction;
import com.avenir.entity.Customer;
import com.avenir.entity.Notification;
import com.avenir.entity.SavingsGoal;
import com.avenir.repository.AccountRepository;
import com.avenir.repository.BankTransactionRepository;
import com.avenir.repository.CustomerRepository;
import com.avenir.repository.SavingsGoalRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Savings goals: money moves out of an account into a goal, and back again. */
@Service
@Transactional(readOnly = true)
public class GoalService {

    static final int MAX_GOALS = 10;
    private static final Set<String> CATEGORIES = Set.of("TRAVEL", "EMERGENCY", "GADGET", "HOME", "EDUCATION", "OTHER");

    private final SavingsGoalRepository goals;
    private final CustomerRepository customers;
    private final AccountRepository accounts;
    private final BankTransactionRepository transactions;
    private final ReauthService reauth;
    private final NotificationService notifier;

    public GoalService(SavingsGoalRepository goals, CustomerRepository customers, AccountRepository accounts,
                       BankTransactionRepository transactions, ReauthService reauth, NotificationService notifier) {
        this.goals = goals;
        this.customers = customers;
        this.accounts = accounts;
        this.transactions = transactions;
        this.reauth = reauth;
        this.notifier = notifier;
    }

    public List<View> list(String email) {
        return goals.findByCustomerEmailOrderByGoalIdDesc(email).stream().map(View::from).toList();
    }

    @Transactional
    public View create(String email, Create request) {
        if (goals.countByCustomerEmail(email) >= MAX_GOALS) throw bad("You can have at most " + MAX_GOALS + " goals");
        if (request.deadline() != null && !request.deadline().isAfter(LocalDate.now())) {
            throw bad("The deadline must be in the future");
        }
        String category = request.category() == null ? "OTHER" : request.category().trim().toUpperCase();
        if (!CATEGORIES.contains(category)) throw bad("Unknown goal type");

        Customer owner = customers.findByEmail(email).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found"));
        return View.from(goals.save(new SavingsGoal(owner, request.name().trim(), category,
                request.targetAmount(), request.deadline())));
    }

    @Transactional
    public View add(String email, Long goalId, Move request) {
        SavingsGoal goal = findOwned(email, goalId);
        Account account = lockOwnedAccount(email, request.accountId());
        if (account.getStatus() != Account.Status.ACTIVE) throw bad("This account is not active");
        if (account.getBalance().compareTo(request.amount()) < 0) throw bad("Insufficient balance");

        boolean wasReached = goal.isReached();
        account.setBalance(account.getBalance().subtract(request.amount()));
        goal.setSavedAmount(goal.getSavedAmount().add(request.amount()));
        transactions.save(new BankTransaction(account.getAccountId(), null, request.amount(),
                "Saved for " + goal.getName(), BankTransaction.Kind.GOAL_DEPOSIT));
        if (!wasReached && goal.isReached()) {
            notifier.send(account.getCustomer(), Notification.Type.INFO, "Goal reached",
                    "You have saved " + goal.getTargetAmount().toPlainString() + " for " + goal.getName() + ".");
        }
        return View.from(goal);
    }

    @Transactional
    public View withdraw(String email, Long goalId, Move request) {
        SavingsGoal goal = findOwned(email, goalId);
        Account account = lockOwnedAccount(email, request.accountId());
        reauth.verify(account.getCustomer(), request.password());
        if (account.getStatus() != Account.Status.ACTIVE) throw bad("This account is not active");
        if (goal.getSavedAmount().compareTo(request.amount()) < 0) throw bad("There is not that much saved in this goal");

        goal.setSavedAmount(goal.getSavedAmount().subtract(request.amount()));
        account.setBalance(account.getBalance().add(request.amount()));
        transactions.save(new BankTransaction(null, account.getAccountId(), request.amount(),
                "Taken from " + goal.getName(), BankTransaction.Kind.GOAL_WITHDRAWAL));
        return View.from(goal);
    }

    @Transactional
    public void delete(String email, Long goalId) {
        SavingsGoal goal = findOwned(email, goalId);
        if (goal.getSavedAmount().signum() > 0) {
            throw bad("Take the saved money out first, then delete the goal");
        }
        goals.delete(goal);
    }

    private SavingsGoal findOwned(String email, Long goalId) {
        return goals.findOwnedForUpdate(goalId, email).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Goal not found"));
    }

    private Account lockOwnedAccount(String email, Long accountId) {
        Account account = accounts.findByIdForUpdate(accountId).orElseThrow(this::notFound);
        if (!account.getCustomer().getEmail().equals(email)) throw notFound();
        return account;
    }

    private ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found");
    }
}
