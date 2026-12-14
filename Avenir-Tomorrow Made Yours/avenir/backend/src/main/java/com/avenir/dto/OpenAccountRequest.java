package com.avenir.dto;

import com.avenir.entity.Account;
import jakarta.validation.constraints.NotNull;

/**
 * What the app sends to open an account: only the type. The owner, number,
 * balance and status are never taken from the request.
 */
public record OpenAccountRequest(
        @NotNull Account.Type accountType
) {
}
