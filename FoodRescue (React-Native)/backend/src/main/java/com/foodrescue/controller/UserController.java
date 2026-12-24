package com.foodrescue.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.foodrescue.dto.response.ProfileResponse;
import com.foodrescue.security.CurrentUser;
import com.foodrescue.service.AuthService;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final AuthService auth;

    public UserController(AuthService auth) {
        this.auth = auth;
    }

    /** The logged-in user's own details: name, email, phone, address, organisation. */
    @GetMapping("/me")
    public ProfileResponse me(@AuthenticationPrincipal Jwt jwt) {
        return auth.profile(CurrentUser.from(jwt).id());
    }
}
