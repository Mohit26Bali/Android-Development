package com.splitmate.splitmate.service;

import com.splitmate.splitmate.dto.BalanceResponse;
import com.splitmate.splitmate.dto.DebtResponse;
import com.splitmate.splitmate.dto.ExpenseRequest;
import com.splitmate.splitmate.dto.ExpenseResponse;
import com.splitmate.splitmate.entity.Category;
import com.splitmate.splitmate.entity.Expense;
import com.splitmate.splitmate.entity.ExpenseShare;
import com.splitmate.splitmate.entity.Member;
import com.splitmate.splitmate.entity.SplitType;
import com.splitmate.splitmate.repository.ExpenseGroupRepository;
import com.splitmate.splitmate.repository.ExpenseRepository;
import com.splitmate.splitmate.repository.ExpenseShareRepository;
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
    private final MemberService memberService;
    private final BalanceService balanceService;
    private final DebtService debtService;
    private final ExpenseGroupRepository groupRepository;

    public ExpenseService(ExpenseRepository expenseRepository,
                          ExpenseShareRepository shareRepository,
                          MemberService memberService,
                          BalanceService balanceService,
                          DebtService debtService,
                          ExpenseGroupRepository groupRepository) {
        this.expenseRepository = expenseRepository;
        this.shareRepository = shareRepository;
        this.memberService = memberService;
        this.balanceService = balanceService;
        this.debtService = debtService;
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

        Division division = divide(request, names);

        Expense expense = new Expense(
                groupId,
                request.description().trim(),
                request.amount(),
                request.paidByMemberId(),
                request.expenseDate());
        expense.setSplitType(division.type());
        expense.setCategory(categoryOf(request));
        expense = expenseRepository.save(expense);

        saveShares(expense, division);

        return toResponse(expense, names);
    }

    // Changes an expense and its split. The old shares are replaced, so the
    // balances (worked out from the shares) follow by themselves.
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ExpenseResponse updateExpense(Long id, Long memberId,
                                         ExpenseRequest request) {
        Expense expense = findExpense(id);
        groupRepository.lockById(expense.getGroupId()); // not during a payment
        memberService.requireMember(expense.getGroupId(), memberId);

        if (expense.isSettlement()) {
            throw badRequest("A payment cannot be edited. Delete it and pay again.");
        }
        if (!expense.getPaidByMemberId().equals(memberId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only the person who paid can edit this");
        }
        if (hasBeenPaidBack(expense)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Someone has already paid this back. "
                            + "Delete that payment first.");
        }
        if (!request.paidByMemberId().equals(expense.getPaidByMemberId())) {
            throw badRequest("The payer cannot be changed");
        }

        Map<Long, String> names = memberNames(expense.getGroupId());
        Division division = divide(request, names);

        expense.update(request.description().trim(), request.amount(),
                request.expenseDate(), division.type(), categoryOf(request));
        expenseRepository.save(expense);

        shareRepository.deleteByExpenseId(id);
        saveShares(expense, division);

        return toResponse(expense, names);
    }

    private Category categoryOf(ExpenseRequest request) {
        return request.category() == null ? Category.OTHER : request.category();
    }

    // Who shares an expense and how much each pays, in the same order
    private record Division(SplitType type, List<Long> participants,
                            List<BigDecimal> amounts) {
    }

    // Checks the people and works out the amounts. Used when adding and editing.
    private Division divide(ExpenseRequest request, Map<Long, String> names) {
        SplitType type = request.splitType() == null
                ? SplitType.EQUAL : request.splitType();

        List<Long> participants = participantsOf(type, request);
        if (participants.size() < 2) {
            throw badRequest("Choose at least two participants");
        }
        if (!names.keySet().containsAll(participants)) {
            throw badRequest("Every participant must be a member of this group");
        }
        return new Division(type, participants, sharesOf(type, request));
    }

    private void saveShares(Expense expense, Division division) {
        for (int i = 0; i < division.participants().size(); i++) {
            shareRepository.save(new ExpenseShare(expense.getId(),
                    division.participants().get(i), division.amounts().get(i)));
        }
    }

    // The people sharing the expense, in the order they were sent
    private List<Long> participantsOf(SplitType type, ExpenseRequest request) {
        if (type == SplitType.EQUAL) {
            if (request.participantIds() == null) {
                return List.of();
            }
            // distinct() removes a member who was sent twice
            return request.participantIds().stream().distinct().toList();
        }

        if (request.splits() == null) {
            return List.of();
        }
        List<Long> ids = request.splits().stream()
                .map(ExpenseRequest.Split::memberId).toList();
        if (ids.stream().distinct().count() != ids.size()) {
            throw badRequest("Each person can appear only once");
        }
        return ids;
    }

    // Each person's amount. The arithmetic is in SplitCalculator.
    private List<BigDecimal> sharesOf(SplitType type, ExpenseRequest request) {
        try {
            if (type == SplitType.EQUAL) {
                return SplitCalculator.equal(request.amount(),
                        participantsOf(type, request).size());
            }
            List<BigDecimal> values = request.splits().stream()
                    .map(ExpenseRequest.Split::value).toList();

            return switch (type) {
                case EXACT -> SplitCalculator.byAmounts(request.amount(), values);
                case PERCENT -> SplitCalculator.byPercent(request.amount(), values);
                default -> SplitCalculator.byShares(request.amount(), values);
            };
        } catch (IllegalArgumentException e) {
            throw badRequest(e.getMessage()); // for example, "add up to 90, not 100"
        }
    }

    // The member pays back what they owe, all of it or just the amount asked. No real money moves; it only
    // records the payment. READ_COMMITTED so that, after waiting for the lock,
    // we see a payment that has just been saved.
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public List<ExpenseResponse> settle(Long groupId, Long memberId,
                                        BigDecimal requested) {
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

        // Pay part of the debt, or all of it when no amount was given
        if (requested != null && requested.compareTo(owed) > 0) {
            throw badRequest("You only owe " + owed.toPlainString());
        }
        owed = requested != null ? requested : owed;

        // The payments this person is asked to make, from "who pays whom"
        // (the same list the app shows), biggest first
        List<DebtResponse> mine = debtService.debts(groupId).stream()
                .filter(debt -> debt.fromMemberId().equals(memberId))
                .toList();

        List<ExpenseResponse> payments = new ArrayList<>();
        for (DebtResponse debt : mine) {
            if (owed.signum() <= 0) {
                break;
            }
            BigDecimal amount = owed.min(debt.amount());

            // Saved as: I paid this amount, and it is all the creditor's share.
            // That raises my balance and lowers theirs by the same amount.
            Expense payment = new Expense(
                    groupId,
                    names.get(memberId) + " paid " + debt.toName(),
                    amount,
                    memberId,
                    LocalDate.now());
            payment.markAsSettlement();
            payment.setCategory(Category.OTHER);
            expenseRepository.save(payment);
            shareRepository.save(new ExpenseShare(
                    payment.getId(), debt.toMemberId(), amount));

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

    // id -> name, for every member of the group
    private Map<Long, String> memberNames(Long groupId) {
        return memberService.membersOf(groupId)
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
                expense.isSettlement(),
                expense.getSplitType().name(),
                expense.isEdited(),
                expense.getCategory().name());
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
