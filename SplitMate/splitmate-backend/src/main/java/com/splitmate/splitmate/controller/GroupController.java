package com.splitmate.splitmate.controller;

import com.splitmate.splitmate.dto.BalanceResponse;
import com.splitmate.splitmate.dto.ExpenseRequest;
import com.splitmate.splitmate.dto.ExpenseResponse;
import com.splitmate.splitmate.dto.MemberResponse;
import com.splitmate.splitmate.entity.ExpenseGroup;
import com.splitmate.splitmate.service.BalanceService;
import com.splitmate.splitmate.service.ExpenseService;
import com.splitmate.splitmate.service.MemberService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

// Everything that belongs to one group
@RestController
@RequestMapping("/api/groups/{groupId}")
public class GroupController {

    private final MemberService memberService;
    private final ExpenseService expenseService;
    private final BalanceService balanceService;

    public GroupController(MemberService memberService,
                           ExpenseService expenseService,
                           BalanceService balanceService) {
        this.memberService = memberService;
        this.expenseService = expenseService;
        this.balanceService = balanceService;
    }

    // The group's name, for the dashboard
    @GetMapping
    public Map<String, Object> getGroup(@PathVariable Long groupId,
                                        @AuthenticationPrincipal Jwt jwt) {
        checkMember(groupId, jwt);
        ExpenseGroup group = memberService.getGroup(groupId);
        return Map.of("id", group.getId(), "name", group.getName());
    }

    @GetMapping("/members")
    public List<MemberResponse> getMembers(@PathVariable Long groupId,
                                           @AuthenticationPrincipal Jwt jwt) {
        checkMember(groupId, jwt);
        return memberService.getMembers(groupId);
    }

    @GetMapping("/expenses")
    public List<ExpenseResponse> getExpenses(@PathVariable Long groupId,
                                             @AuthenticationPrincipal Jwt jwt) {
        checkMember(groupId, jwt);
        return expenseService.getExpenses(groupId);
    }

    // @Valid runs the rules written in ExpenseRequest
    @PostMapping("/expenses")
    @ResponseStatus(HttpStatus.CREATED)
    public ExpenseResponse createExpense(
            @PathVariable Long groupId,
            @Valid @RequestBody ExpenseRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        checkMember(groupId, jwt);
        return expenseService.createExpense(groupId, request);
    }

    // Pays off what the logged-in member owes. Who is paying comes from the
    // token, so nobody can pay in someone else's name.
    @PostMapping("/settle")
    @ResponseStatus(HttpStatus.CREATED)
    public List<ExpenseResponse> settle(
            @PathVariable Long groupId,
            @AuthenticationPrincipal Jwt jwt) {
        checkMember(groupId, jwt);
        return expenseService.settle(groupId, memberId(jwt));
    }

    @GetMapping("/balances")
    public List<BalanceResponse> getBalances(@PathVariable Long groupId,
                                             @AuthenticationPrincipal Jwt jwt) {
        checkMember(groupId, jwt);
        return balanceService.getBalances(groupId);
    }

    // Who is calling is read from the token, never from the request
    private Long memberId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    private void checkMember(Long groupId, Jwt jwt) {
        memberService.requireMember(groupId, memberId(jwt));
    }
}
