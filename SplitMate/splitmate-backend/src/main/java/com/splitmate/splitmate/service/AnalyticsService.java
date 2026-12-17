package com.splitmate.splitmate.service;

import com.splitmate.splitmate.dto.AnalyticsResponse;
import com.splitmate.splitmate.dto.AnalyticsResponse.CategorySpend;
import com.splitmate.splitmate.dto.AnalyticsResponse.ExpenseSpend;
import com.splitmate.splitmate.dto.AnalyticsResponse.MemberSpend;
import com.splitmate.splitmate.entity.Expense;
import com.splitmate.splitmate.entity.ExpenseShare;
import com.splitmate.splitmate.entity.Member;
import com.splitmate.splitmate.repository.ExpenseRepository;
import com.splitmate.splitmate.repository.ExpenseShareRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

// The figures behind the charts
@Service
public class AnalyticsService {

    // A personal chart shows this many expenses, and the rest as "Others"
    private static final int MAX_SLICES = 5;

    private final ExpenseRepository expenseRepository;
    private final ExpenseShareRepository shareRepository;
    private final MemberService memberService;

    public AnalyticsService(ExpenseRepository expenseRepository,
                            ExpenseShareRepository shareRepository,
                            MemberService memberService) {
        this.expenseRepository = expenseRepository;
        this.shareRepository = shareRepository;
        this.memberService = memberService;
    }

    // memberId is the logged-in person, for the personal charts
    public AnalyticsResponse spending(Long groupId, Long memberId) {
        memberService.getGroup(groupId);

        // real purchases only: paying someone back is not spending
        List<Expense> purchases = expenseRepository
                .findByGroupIdOrderByExpenseDateDescIdDesc(groupId)
                .stream()
                .filter(expense -> !expense.isSettlement())
                .toList();

        List<ExpenseShare> shares = purchases.isEmpty()
                ? List.of()
                : shareRepository.findByExpenseIdIn(
                        purchases.stream().map(Expense::getId).toList());

        BigDecimal total = sum(purchases.stream().map(Expense::getAmount));
        List<Member> members = memberService.membersOf(groupId);

        List<MemberSpend> paid = members.stream()
                .map(member -> memberSpend(member, total, sum(purchases.stream()
                        .filter(e -> e.getPaidByMemberId().equals(member.getId()))
                        .map(Expense::getAmount))))
                .toList();

        List<MemberSpend> used = members.stream()
                .map(member -> memberSpend(member, total, sum(shares.stream()
                        .filter(s -> s.getMemberId().equals(member.getId()))
                        .map(ExpenseShare::getShareAmount))))
                .toList();

        // Personal: what each expense cost me (my share of it)
        Map<Long, String> names = purchases.stream()
                .collect(Collectors.toMap(Expense::getId, Expense::getDescription));
        Map<Long, BigDecimal> myShares = shares.stream()
                .filter(s -> s.getMemberId().equals(memberId))
                .collect(Collectors.toMap(ExpenseShare::getExpenseId,
                        ExpenseShare::getShareAmount, BigDecimal::add));
        List<ExpenseSpend> myShare = slices(myShares, names);

        // Personal: the expenses I paid
        Map<Long, BigDecimal> myPaid = purchases.stream()
                .filter(e -> e.getPaidByMemberId().equals(memberId))
                .collect(Collectors.toMap(Expense::getId, Expense::getAmount));
        List<ExpenseSpend> paidSlices = slices(myPaid, names);

        // By category: add up the expenses of each kind
        Map<Long, com.splitmate.splitmate.entity.Category> kinds = purchases.stream()
                .collect(Collectors.toMap(Expense::getId, Expense::getCategory));
        Map<Long, BigDecimal> amounts = purchases.stream()
                .collect(Collectors.toMap(Expense::getId, Expense::getAmount));

        return new AnalyticsResponse(
                total, paid, used,
                sum(myShares.values().stream()), myShare,
                sum(myPaid.values().stream()), paidSlices,
                categories(amounts, kinds), categories(myShares, kinds));
    }

    // Adds up the amounts of each category, the biggest first
    private List<CategorySpend> categories(
            Map<Long, BigDecimal> amounts,
            Map<Long, com.splitmate.splitmate.entity.Category> kinds) {
        Map<com.splitmate.splitmate.entity.Category, BigDecimal> totals =
                new java.util.EnumMap<>(com.splitmate.splitmate.entity.Category.class);
        amounts.forEach((id, amount) ->
                totals.merge(kinds.get(id), amount, BigDecimal::add));

        BigDecimal all = sum(totals.values().stream());
        return totals.entrySet().stream()
                .filter(entry -> entry.getValue().signum() > 0)
                .sorted(Map.Entry.<com.splitmate.splitmate.entity.Category, BigDecimal>comparingByValue().reversed())
                .map(entry -> new CategorySpend(entry.getKey().name(),
                        entry.getValue(), percent(entry.getValue(), all)))
                .toList();
    }

    // Largest expenses first; the smallest are added up as "Others"
    private List<ExpenseSpend> slices(Map<Long, BigDecimal> amounts,
                                      Map<Long, String> names) {
        BigDecimal total = sum(amounts.values().stream());

        List<Map.Entry<Long, BigDecimal>> sorted = amounts.entrySet().stream()
                .filter(entry -> entry.getValue().signum() > 0)
                .sorted(Map.Entry.<Long, BigDecimal>comparingByValue().reversed())
                .toList();

        List<ExpenseSpend> result = new ArrayList<>();
        BigDecimal others = BigDecimal.ZERO;

        for (int i = 0; i < sorted.size(); i++) {
            Map.Entry<Long, BigDecimal> entry = sorted.get(i);
            if (i < MAX_SLICES) {
                result.add(new ExpenseSpend(entry.getKey(),
                        names.get(entry.getKey()), entry.getValue(),
                        percent(entry.getValue(), total)));
            } else {
                others = others.add(entry.getValue());
            }
        }
        if (others.signum() > 0) {
            result.add(new ExpenseSpend(null, "Others", others, percent(others, total)));
        }
        return result;
    }

    private MemberSpend memberSpend(Member member, BigDecimal total, BigDecimal amount) {
        return new MemberSpend(member.getId(), member.getName(), amount,
                percent(amount, total));
    }

    private BigDecimal percent(BigDecimal amount, BigDecimal total) {
        return total.signum() == 0
                ? BigDecimal.ZERO.setScale(1)
                : amount.multiply(BigDecimal.valueOf(100))
                        .divide(total, 1, RoundingMode.HALF_UP);
    }

    private BigDecimal sum(java.util.stream.Stream<BigDecimal> amounts) {
        return amounts.reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
