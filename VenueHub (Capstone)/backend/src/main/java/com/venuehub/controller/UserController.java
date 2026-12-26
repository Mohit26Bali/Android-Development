package com.venuehub.controller;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.venuehub.dto.request.ChangePasswordRequest;
import com.venuehub.dto.request.InterestsRequest;
import com.venuehub.dto.request.UpdateContactRequest;
import com.venuehub.dto.request.UpdateNameRequest;
import com.venuehub.dto.response.ProfileResponse;
import com.venuehub.security.CurrentUser;
import com.venuehub.service.ProfileService;

import jakarta.validation.Valid;

/** The signed-in person's own profile and the later sign-up steps. */
@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final ProfileService profile;

    public UserController(ProfileService profile) {
        this.profile = profile;
    }

    @GetMapping("/me")
    public ProfileResponse me(@AuthenticationPrincipal Jwt jwt) {
        return profile.get(CurrentUser.from(jwt).id());
    }

    /** Sign-up step 2 (also used by Profile): phone and address. */
    @PutMapping("/me")
    public ProfileResponse update(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody UpdateContactRequest request) {
        return profile.updateContact(CurrentUser.from(jwt).id(), request);
    }

    /** Change my name (the email stays fixed). */
    @PutMapping("/me/name")
    public ProfileResponse rename(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody UpdateNameRequest request) {
        return profile.rename(CurrentUser.from(jwt).id(), request);
    }

    /** Sign-up step 3: what the member will use VenueHub for. An empty list skips it. */
    @PutMapping("/me/interests")
    public ProfileResponse interests(@AuthenticationPrincipal Jwt jwt, @RequestBody InterestsRequest request) {
        return profile.saveInterests(CurrentUser.from(jwt).id(), request);
    }

    @PutMapping("/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ChangePasswordRequest request) {
        profile.changePassword(CurrentUser.from(jwt).id(), request);
    }
}
