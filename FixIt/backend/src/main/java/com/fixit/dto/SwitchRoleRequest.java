package com.fixit.dto;

import jakarta.validation.constraints.*;

public record SwitchRoleRequest(@NotBlank(message = "Role is required") @Pattern(regexp = "RESIDENT|TECHNICIAN", message = "Role must be RESIDENT or TECHNICIAN") String role) {
}
