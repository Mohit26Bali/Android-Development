package com.foodrescue.security;

import org.springframework.security.oauth2.jwt.Jwt;

/** The logged-in user, read from the JWT claims. */
public record CurrentUser(Long id, String name, Long organisationId) {

    public static CurrentUser from(Jwt jwt) {
        Number userId = jwt.getClaim("userId");
        Number organisationId = jwt.getClaim("organisationId");
        return new CurrentUser(userId.longValue(), jwt.getClaimAsString("name"),
                organisationId == null ? null : organisationId.longValue());
    }
}
