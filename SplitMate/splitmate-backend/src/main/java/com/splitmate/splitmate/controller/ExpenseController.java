package com.splitmate.splitmate.controller;

import com.splitmate.splitmate.dto.ExpenseRequest;
import com.splitmate.splitmate.dto.ExpenseResponse;
import jakarta.validation.Valid;
import com.splitmate.splitmate.service.ExpenseService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

// One expense, found by its id
@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;

    public ExpenseController(ExpenseService expenseService) {
        this.expenseService = expenseService;
    }

    // GET /api/expenses/5 puts 5 into "id"
    @GetMapping("/{id}")
    public ExpenseResponse getExpense(@PathVariable Long id,
                                      @AuthenticationPrincipal Jwt jwt) {
        return expenseService.getExpense(id, Long.valueOf(jwt.getSubject()));
    }

    // Changes an expense: only its payer, and not once it has been paid back
    @PutMapping("/{id}")
    public ExpenseResponse updateExpense(@PathVariable Long id,
                                         @Valid @RequestBody ExpenseRequest request,
                                         @AuthenticationPrincipal Jwt jwt) {
        return expenseService.updateExpense(
                id, Long.valueOf(jwt.getSubject()), request);
    }

    // 204 means "done, nothing to send back"
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteExpense(@PathVariable Long id,
                              @AuthenticationPrincipal Jwt jwt) {
        expenseService.deleteExpense(id, Long.valueOf(jwt.getSubject()));
    }
}
