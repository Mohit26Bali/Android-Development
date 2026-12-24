package com.greencollect.dto.request;

import java.math.BigDecimal;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** 0 kg is allowed for a material that was promised but not handed over. */
public record WeighInRequest(
        @NotEmpty(message = "Weigh at least one material")
        @Size(max = 20, message = "Too many materials") List<@Valid @NotNull(message = "Choose a material") Weight> weights,
        @Size(max = 300, message = "Note can be at most 300 characters") String note,
        @Size(min = 8, max = 64, message = "Must be 8 to 64 characters") String clientKey) {

    public record Weight(
            @NotNull(message = "Choose a material") Long categoryId,
            @NotNull(message = "Enter the weight")
            @DecimalMin(value = "0", message = "Cannot be less than 0")
            @DecimalMax(value = "2000", message = "At most 2000 kg")
            @Digits(integer = 4, fraction = 2, message = "Use at most 2 decimals") BigDecimal kg) {
    }
}
