package com.avenir.controller;

import com.avenir.dto.AccountResponse;
import com.avenir.dto.BalanceResponse;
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

    public AccountController(AccountService accountService) {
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
                authentication.getName(), request.accountType());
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
    public List<TransactionResponse> history(Authentication authentication,
                                             @PathVariable Long id) {
        return accountService.getHistory(authentication.getName(), id);
    }
}
