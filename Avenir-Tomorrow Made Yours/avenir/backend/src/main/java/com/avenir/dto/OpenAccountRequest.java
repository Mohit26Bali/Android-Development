package com.avenir.dto;

import com.avenir.entity.Account;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * What the app sends to open an account: the type and the password. The owner, number,
 * balance and status are never taken from the request.
 */
public record OpenAccountRequest(
        @NotNull Account.Type accountType,
        @NotBlank String password // the owner confirms with the login password
) {
}
