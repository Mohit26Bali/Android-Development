package com.splitmate.splitmate.controller;

import com.splitmate.splitmate.dto.AddMemberRequest;
import com.splitmate.splitmate.dto.AnalyticsResponse;
import com.splitmate.splitmate.dto.BalanceResponse;
import com.splitmate.splitmate.dto.DebtResponse;
import com.splitmate.splitmate.dto.ExpenseRequest;
import com.splitmate.splitmate.dto.ExpenseResponse;
import com.splitmate.splitmate.dto.GroupResponse;
import com.splitmate.splitmate.dto.MemberResponse;
import com.splitmate.splitmate.dto.SettleRequest;
import com.splitmate.splitmate.service.AnalyticsService;
import com.splitmate.splitmate.service.BalanceService;
import com.splitmate.splitmate.service.DebtService;
import com.splitmate.splitmate.service.ExpenseService;
import com.splitmate.splitmate.service.GroupService;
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

// Everything that belongs to one group
@RestController
@RequestMapping("/api/groups/{groupId}")
public class GroupController {

    private final MemberService memberService;
    private final ExpenseService expenseService;
    private final BalanceService balanceService;
    private final GroupService groupService;
    private final AnalyticsService analyticsService;
    private final DebtService debtService;

    public GroupController(MemberService memberService,
                           ExpenseService expenseService,
                           BalanceService balanceService,
                           GroupService groupService,
                           AnalyticsService analyticsService,
                           DebtService debtService) {
        this.memberService = memberService;
        this.expenseService = expenseService;
        this.balanceService = balanceService;
        this.groupService = groupService;
        this.analyticsService = analyticsService;
        this.debtService = debtService;
    }

    // The group's name and join code
    @GetMapping
    public GroupResponse getGroup(@PathVariable Long groupId,
                                  @AuthenticationPrincipal Jwt jwt) {
        checkMember(groupId, jwt);
        return groupService.get(groupId);
    }

    @GetMapping("/members")
    public List<MemberResponse> getMembers(@PathVariable Long groupId,
                                           @AuthenticationPrincipal Jwt jwt) {
        checkMember(groupId, jwt);
        return memberService.getMembers(groupId);
    }

    // Adds someone to the group by their email. Any member of the group may do it.
    @PostMapping("/members")
    @ResponseStatus(HttpStatus.CREATED)
    public MemberResponse addMember(@PathVariable Long groupId,
                                    @Valid @RequestBody AddMemberRequest request,
                                    @AuthenticationPrincipal Jwt jwt) {
        checkMember(groupId, jwt);
        return groupService.addMember(groupId, request.email());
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

    // Pays what the logged-in member owes: all of it, or the amount in the body.
    // Who is paying comes from the token, so nobody can pay in someone else's name.
    @PostMapping("/settle")
    @ResponseStatus(HttpStatus.CREATED)
    public List<ExpenseResponse> settle(
            @PathVariable Long groupId,
            @Valid @RequestBody(required = false) SettleRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        checkMember(groupId, jwt);
        return expenseService.settle(
                groupId, memberId(jwt), request == null ? null : request.amount());
    }

    @GetMapping("/balances")
    public List<BalanceResponse> getBalances(@PathVariable Long groupId,
                                             @AuthenticationPrincipal Jwt jwt) {
        checkMember(groupId, jwt);
        return balanceService.getBalances(groupId);
    }

    // Who should pay whom, the fewest payments that settle the group
    @GetMapping("/debts")
    public List<DebtResponse> getDebts(@PathVariable Long groupId,
                                       @AuthenticationPrincipal Jwt jwt) {
        checkMember(groupId, jwt);
        return debtService.debts(groupId);
    }

    // The figures for the charts: the group, and the logged-in person's own
    @GetMapping("/analytics")
    public AnalyticsResponse getAnalytics(@PathVariable Long groupId,
                                          @AuthenticationPrincipal Jwt jwt) {
        checkMember(groupId, jwt);
        return analyticsService.spending(groupId, memberId(jwt));
    }

    // Who is calling is read from the token, never from the request
    private Long memberId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    private void checkMember(Long groupId, Jwt jwt) {
        memberService.requireMember(groupId, memberId(jwt));
    }
}
