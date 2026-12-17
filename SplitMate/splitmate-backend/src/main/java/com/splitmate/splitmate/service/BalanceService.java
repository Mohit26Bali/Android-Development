package com.splitmate.splitmate.service;

import com.splitmate.splitmate.dto.BalanceResponse;
import com.splitmate.splitmate.entity.Expense;
import com.splitmate.splitmate.entity.ExpenseShare;
import com.splitmate.splitmate.entity.Member;
import com.splitmate.splitmate.repository.ExpenseRepository;
import com.splitmate.splitmate.repository.ExpenseShareRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
public class BalanceService {

    private final ExpenseRepository expenseRepository;
    private final ExpenseShareRepository shareRepository;
    private final MemberService memberService;

    public BalanceService(ExpenseRepository expenseRepository,
                          ExpenseShareRepository shareRepository,
                          MemberService memberService) {
        this.expenseRepository = expenseRepository;
        this.shareRepository = shareRepository;
        this.memberService = memberService;
    }

    public List<BalanceResponse> getBalances(Long groupId) {
        memberService.getGroup(groupId);
        List<Expense> expenses = expenseRepository
                .findByGroupIdOrderByExpenseDateDescIdDesc(groupId);

        // Only the shares of THIS group's expenses, as a person can be in many groups
        List<ExpenseShare> shares = expenses.isEmpty()
                ? List.of()
                : shareRepository.findByExpenseIdIn(
                        expenses.stream().map(Expense::getId).toList());

        return memberService.membersOf(groupId)
                .stream()
                .map(member -> balanceOf(member, expenses, shares))
                .toList();
    }

    // balance = paid - own shares + paid back to others - received from others
    private BalanceResponse balanceOf(Member member, List<Expense> expenses,
                                      List<ExpenseShare> allShares) {
        Long id = member.getId();
        List<ExpenseShare> shares = allShares.stream()
                .filter(s -> s.getMemberId().equals(id))
                .toList();

        // payments between members are stored as expenses marked "settlement"
        Set<Long> payments = expenses.stream()
                .filter(Expense::isSettlement)
                .map(Expense::getId)
                .collect(Collectors.toSet());

        BigDecimal totalPaid = sum(expenses.stream()
                .filter(e -> !e.isSettlement() && e.getPaidByMemberId().equals(id))
                .map(Expense::getAmount));
        BigDecimal paidBack = sum(expenses.stream()
                .filter(e -> e.isSettlement() && e.getPaidByMemberId().equals(id))
                .map(Expense::getAmount));
        BigDecimal totalShare = sum(shares.stream()
                .filter(s -> !payments.contains(s.getExpenseId()))
                .map(ExpenseShare::getShareAmount));
        BigDecimal received = sum(shares.stream()
                .filter(s -> payments.contains(s.getExpenseId()))
                .map(ExpenseShare::getShareAmount));

        return new BalanceResponse(
                id,
                member.getName(),
                totalPaid,
                totalShare,
                paidBack,
                received,
                totalPaid.subtract(totalShare).add(paidBack).subtract(received));
    }

    private BigDecimal sum(Stream<BigDecimal> amounts) {
        return amounts.reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
