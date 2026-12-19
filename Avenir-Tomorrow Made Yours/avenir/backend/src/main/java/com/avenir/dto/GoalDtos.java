package com.avenir.dto;

import com.avenir.entity.SavingsGoal;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

/** Savings goals: the requests and what the app sees. */
public final class GoalDtos {

    private GoalDtos() {}

    public record Create(
            @NotBlank @Size(max = 40) String name,
            String category,
            @NotNull @DecimalMin("1.00") @Digits(integer = 13, fraction = 2) BigDecimal targetAmount,
            LocalDate deadline
    ) {}

    /** Put money in, or take it back out (taking out needs the password). */
    public record Move(
            @NotNull Long accountId,
            @NotNull @DecimalMin("0.01") @Digits(integer = 13, fraction = 2) BigDecimal amount,
            String password
    ) {}

    public record View(Long goalId, String name, String category, BigDecimal targetAmount,
                       BigDecimal savedAmount, LocalDate deadline, boolean reached) {
        public static View from(SavingsGoal g) {
            return new View(g.getGoalId(), g.getName(), g.getCategory(), g.getTargetAmount(),
                    g.getSavedAmount(), g.getDeadline(), g.isReached());
        }
    }
}
