package com.avenir.controller;

import com.avenir.dto.AccountResponse;
import com.avenir.dto.BalanceResponse;
import com.avenir.dto.CashRequest;
import com.avenir.service.CashService;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.RequestParam;
import com.avenir.dto.OpenAccountRequest;
import com.avenir.dto.TransactionResponse;
import com.avenir.service.AccountService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * The account endpoints (CUSTOMER only, see SecurityConfig).
 * authentication.getName() is the email inside the token.
 */
@RestController
@RequestMapping("/api/accounts")
public class AccountController {

    private final AccountService accountService;

    private final CashService cashService;

    public AccountController(AccountService accountService, CashService cashService) {
        this.cashService = cashService;
        this.accountService = accountService;
    }

    // GET /api/accounts
    @GetMapping
    public List<AccountResponse> myAccounts(Authentication authentication) {
        return accountService.getMyAccounts(authentication.getName());
    }

    // POST /api/accounts : open a new account. 201 = created
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AccountResponse open(Authentication authentication,
                                @Valid @RequestBody OpenAccountRequest request) {
        return accountService.openAccount(
                authentication.getName(), request.accountType(), request.password());
    }

    // GET /api/accounts/{id}
    @GetMapping("/{id}")
    public AccountResponse account(Authentication authentication,
                                   @PathVariable Long id) {
        return accountService.getMyAccount(authentication.getName(), id);
    }

    // GET /api/accounts/{id}/balance
    @GetMapping("/{id}/balance")
    public BalanceResponse balance(Authentication authentication,
                                   @PathVariable Long id) {
        return accountService.getBalance(authentication.getName(), id);
    }

    // GET /api/accounts/{id}/transactions
    @GetMapping("/{id}/transactions")
    // Optional filters: ?type=CREDIT|DEBIT &from=2026-12-01 &to=2026-12-31 &q=rent
    public List<TransactionResponse> history(Authentication authentication,
                                             @PathVariable Long id,
                                             @RequestParam(required = false) String type,
                                             @RequestParam(required = false)
                                             @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                             @RequestParam(required = false)
                                             @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                             @RequestParam(required = false) String q) {
        return accountService.getHistory(authentication.getName(), id, type, from, to, q);
    }

    // POST /api/accounts/{id}/deposit : add money
    @PostMapping("/{id}/deposit")
    public TransactionResponse deposit(Authentication authentication, @PathVariable Long id,
                                       @Valid @RequestBody CashRequest request) {
        return cashService.deposit(authentication.getName(), id, request);
    }

    // POST /api/accounts/{id}/withdraw : take money out (needs the password)
    @PostMapping("/{id}/withdraw")
    public TransactionResponse withdraw(Authentication authentication, @PathVariable Long id,
                                        @Valid @RequestBody CashRequest request) {
        return cashService.withdraw(authentication.getName(), id, request);
    }
}
