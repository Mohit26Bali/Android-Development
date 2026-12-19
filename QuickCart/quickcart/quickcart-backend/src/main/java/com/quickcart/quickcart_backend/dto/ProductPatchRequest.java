package com.quickcart.quickcart_backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

/**
 * For PATCH: every field is optional, and null means "leave it as it is".
 * The checks apply only to the fields that are sent.
 */
public record ProductPatchRequest(
        @Pattern(regexp = "(?s).*\\S.*", message = "must not be blank") String name,
        @DecimalMin(value = "0.0", inclusive = false) BigDecimal price,
        @Pattern(regexp = "(?s).*\\S.*", message = "must not be blank") String category,
        @Pattern(regexp = "(?s).*\\S.*", message = "must not be blank") String description,
        List<String> features,
        @Min(0) Integer stockQuantity,
        // null leaves the picture unchanged, "" removes it
        @Size(max = 500) @Pattern(regexp = "^$|^https?://\\S+$", message = "must be a web address starting with http:// or https://") String imageUrl
) {
}
