package com.venuehub.dto.response;

import com.venuehub.entity.Role;

/** onboardingDone false means the app should continue the sign-up steps. */
public record AuthResponse(String token, Long userId, String name, Role role, boolean onboardingDone) {
}
