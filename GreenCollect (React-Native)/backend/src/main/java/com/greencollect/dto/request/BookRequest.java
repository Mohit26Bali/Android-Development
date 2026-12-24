package com.greencollect.dto.request;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import com.greencollect.entity.QuantityUnit;
import com.greencollect.entity.RepeatEvery;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * A pickup to book. Name and phone may be left out when signed in: the account's own are used.
 * There is no status: a new request always starts as REQUESTED.
 */
public record BookRequest(
        @Size(max = 60, message = "Name can be at most 60 characters") String requesterName,
        @Pattern(regexp = "\\+?[0-9 -]{7,18}", message = "This is not a phone number") String contact,
        @NotBlank(message = "Enter the address")
        @Size(max = 200, message = "Address can be at most 200 characters") String address,
        @NotBlank(message = "Enter the area")
        @Size(max = 60, message = "Area can be at most 60 characters") String area,
        @NotNull(message = "Choose a date") LocalDate preferredDate,
        @NotNull(message = "Enter how much there is")
        @DecimalMin(value = "0", inclusive = false, message = "Must be more than 0")
        @DecimalMax(value = "2000", message = "At most 2000. Please contact us for more.")
        @Digits(integer = 4, fraction = 2, message = "Use at most 2 decimals") BigDecimal estimatedQuantity,
        @NotNull(message = "Choose kilos or bags") QuantityUnit quantityUnit,
        @Size(max = 300, message = "Instructions can be at most 300 characters") String instructions,
        @NotEmpty(message = "Choose at least one material")
        @Size(max = 20, message = "Too many materials") List<@Valid @NotNull(message = "Choose a material") Item> items,
        RepeatEvery repeatEvery,
        // Where the address is on the map, if the phone may know. Both or neither.
        @DecimalMin(value = "-90", message = "Not a latitude") @DecimalMax(value = "90", message = "Not a latitude") Double latitude,
        @DecimalMin(value = "-180", message = "Not a longitude") @DecimalMax(value = "180", message = "Not a longitude") Double longitude,
        @Size(min = 8, max = 64, message = "Must be 8 to 64 characters") String clientKey) {

    public record Item(
            @NotNull(message = "Choose a material") Long categoryId,
            @DecimalMin(value = "0", inclusive = false, message = "Must be more than 0")
            @DecimalMax(value = "2000", message = "At most 2000")
            @Digits(integer = 4, fraction = 2, message = "Use at most 2 decimals") BigDecimal quantity,
            @Size(max = 200, message = "Notes can be at most 200 characters") String notes) {
    }
}
