package com.avenir.controller;

import com.avenir.dto.AccountResponse;
import com.avenir.dto.BalanceResponse;
import com.avenir.dto.TransactionResponse;
import com.avenir.service.AccountService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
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
