package com.splitmate.splitmate.service;

import com.splitmate.splitmate.dto.BalanceResponse;
import com.splitmate.splitmate.dto.ExpenseRequest;
import com.splitmate.splitmate.dto.ExpenseResponse;
import com.splitmate.splitmate.entity.Expense;
import com.splitmate.splitmate.entity.ExpenseShare;
import com.splitmate.splitmate.entity.Member;
import com.splitmate.splitmate.repository.ExpenseGroupRepository;
import com.splitmate.splitmate.repository.ExpenseRepository;
import com.splitmate.splitmate.repository.ExpenseShareRepository;
import com.splitmate.splitmate.repository.MemberRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final ExpenseShareRepository shareRepository;
    private final MemberRepository memberRepository;
    private final MemberService memberService;
    private final BalanceService balanceService;
    private final ExpenseGroupRepository groupRepository;

    public ExpenseService(ExpenseRepository expenseRepository,
                          ExpenseShareRepository shareRepository,
                          MemberRepository memberRepository,
                          MemberService memberService,
                          BalanceService balanceService,
                          ExpenseGroupRepository groupRepository) {
        this.expenseRepository = expenseRepository;
        this.shareRepository = shareRepository;
        this.memberRepository = memberRepository;
        this.memberService = memberService;
        this.balanceService = balanceService;
        this.groupRepository = groupRepository;
    }

    public List<ExpenseResponse> getExpenses(Long groupId) {
        memberService.getGroup(groupId);
        Map<Long, String> names = memberNames(groupId);

        return expenseRepository
                .findByGroupIdOrderByExpenseDateDescIdDesc(groupId)
                .stream()
                .map(expense -> toResponse(expense, names))
                .toList();
    }

    public ExpenseResponse getExpense(Long id, Long memberId) {
        Expense expense = findExpense(id);
        memberService.requireMember(expense.getGroupId(), memberId);

        return toResponse(expense, memberNames(expense.getGroupId()));
    }

    // The expense and its shares are saved together, or not at all
    @Transactional
    public ExpenseResponse createExpense(Long groupId,
                                         ExpenseRequest request) {
        memberService.getGroup(groupId);
        Map<Long, String> names = memberNames(groupId);

        if (!names.containsKey(request.paidByMemberId())) {
            throw badRequest("Payer is not a member of this group");
        }

        // distinct() removes a member who was sent twice
        List<Long> participants =
                request.participantIds().stream().distinct().toList();

        if (participants.size() < 2) {
            throw badRequest("Choose at least two participants");
        }
        if (!names.keySet().containsAll(participants)) {
            throw badRequest("Every participant must be a member of this group");
        }

        // every participant must get at least one paisa
        if (request.amount().movePointRight(2).longValue() < participants.size()) {
            throw badRequest("Amount is too small to split");
        }

        Expense expense = expenseRepository.save(new Expense(
                groupId,
                request.description().trim(),
                request.amount(),
                request.paidByMemberId(),
                request.expenseDate()));

        List<BigDecimal> amounts =
                splitEqually(request.amount(), participants.size());

        for (int i = 0; i < participants.size(); i++) {
            shareRepository.save(new ExpenseShare(
                    expense.getId(), participants.get(i), amounts.get(i)));
        }

        return toResponse(expense, names);
    }

    // The member pays back everything they owe. No real money moves; it only
    // records the payment. READ_COMMITTED so that, after waiting for the lock,
    // we see a payment that has just been saved.
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public List<ExpenseResponse> settle(Long groupId, Long memberId) {
        groupRepository.lockById(groupId);
        memberService.getGroup(groupId);
        Map<Long, String> names = memberNames(groupId);

        if (!names.containsKey(memberId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You are not a member of this group");
        }

        List<BalanceResponse> balances = balanceService.getBalances(groupId);

        BigDecimal owed = balances.stream()
                .filter(b -> b.memberId().equals(memberId))
                .map(BalanceResponse::balance)
                .findFirst()
                .orElse(BigDecimal.ZERO)
                .negate();

        if (owed.signum() <= 0) {
            throw badRequest("You have nothing to pay");
        }

        // Pay the people who are owed money, biggest amount first
        List<BalanceResponse> creditors = balances.stream()
                .filter(b -> b.balance().signum() > 0)
                .sorted(Comparator.comparing(BalanceResponse::balance).reversed())
                .toList();

        List<ExpenseResponse> payments = new ArrayList<>();
        for (BalanceResponse creditor : creditors) {
            if (owed.signum() <= 0) {
                break;
            }
            BigDecimal amount = owed.min(creditor.balance());

            // Saved as: I paid this amount, and it is all the creditor's share.
            // That raises my balance and lowers theirs by the same amount.
            Expense payment = new Expense(
                    groupId,
                    names.get(memberId) + " paid " + creditor.memberName(),
                    amount,
                    memberId,
                    LocalDate.now());
            payment.markAsSettlement();
            expenseRepository.save(payment);
            shareRepository.save(new ExpenseShare(
                    payment.getId(), creditor.memberId(), amount));

            payments.add(toResponse(payment, names));
            owed = owed.subtract(amount);
        }
        return payments;
    }

    // Removes an expense and its shares together
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void deleteExpense(Long id, Long memberId) {
        Expense expense = findExpense(id);
        groupRepository.lockById(expense.getGroupId()); // not while paying
        memberService.requireMember(expense.getGroupId(), memberId);

        if (!expense.getPaidByMemberId().equals(memberId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only the person who paid can delete this");
        }
        if (!expense.isSettlement() && hasBeenPaidBack(expense)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Someone has already paid this back. "
                            + "Delete that payment first.");
        }
        shareRepository.deleteByExpenseId(id);
        expenseRepository.deleteById(id);
    }

    private Expense findExpense(Long id) {
        return expenseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Expense not found"));
    }

    // True if someone who shares this expense made a payment after it was added
    private boolean hasBeenPaidBack(Expense expense) {
        List<Long> sharers = shareRepository.findByExpenseId(expense.getId())
                .stream()
                .map(ExpenseShare::getMemberId)
                .filter(id -> !id.equals(expense.getPaidByMemberId()))
                .toList();

        return expenseRepository
                .findByGroupIdOrderByExpenseDateDescIdDesc(expense.getGroupId())
                .stream()
                .anyMatch(other -> other.isSettlement()
                        && !other.getCreatedAt().isBefore(expense.getCreatedAt())
                        && sharers.contains(other.getPaidByMemberId()));
    }

    // Splits in paise (whole numbers), so the shares add up to the total.
    // Example: 100.00 among 3 = 33.34, 33.33, 33.33
    private List<BigDecimal> splitEqually(BigDecimal amount, int people) {
        long totalPaise = amount.movePointRight(2).longValueExact();
        long each = totalPaise / people;      // whole-number division
        long leftOver = totalPaise % people;  // paise still to hand out

        List<BigDecimal> shares = new ArrayList<>();
        for (int i = 0; i < people; i++) {
            long paise = i < leftOver ? each + 1 : each;
            shares.add(BigDecimal.valueOf(paise, 2));
        }
        return shares;
    }

    // id -> name, for every member of the group
    private Map<Long, String> memberNames(Long groupId) {
        return memberRepository.findByGroupId(groupId)
                .stream()
                .collect(Collectors.toMap(Member::getId, Member::getName));
    }

    // Builds the response from the expense, its shares and the names
    private ExpenseResponse toResponse(Expense expense,
                                       Map<Long, String> names) {
        List<ExpenseResponse.Share> shares = shareRepository
                .findByExpenseId(expense.getId())
                .stream()
                .map(share -> new ExpenseResponse.Share(
                        share.getMemberId(),
                        names.get(share.getMemberId()),
                        share.getShareAmount()))
                .toList();

        return new ExpenseResponse(
                expense.getId(),
                expense.getDescription(),
                expense.getAmount(),
                expense.getPaidByMemberId(),
                names.get(expense.getPaidByMemberId()),
                expense.getExpenseDate(),
                shares,
                expense.isSettlement());
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
