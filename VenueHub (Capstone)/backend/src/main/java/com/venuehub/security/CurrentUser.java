package com.venuehub.security;

import org.springframework.security.oauth2.jwt.Jwt;

/** The logged-in user, read from the JWT claims. The server never trusts an id sent by the app. */
public record CurrentUser(Long id, String name) {

    public static CurrentUser from(Jwt jwt) {
        Number userId = jwt.getClaim("userId");
        return new CurrentUser(userId.longValue(), jwt.getClaimAsString("name"));
    }
}
