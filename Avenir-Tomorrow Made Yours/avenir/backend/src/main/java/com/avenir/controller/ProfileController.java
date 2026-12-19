package com.avenir.controller;

import com.avenir.dto.ChangePasswordRequest;
import com.avenir.dto.LoginResponse;
import com.avenir.dto.ProfileResponse;
import com.avenir.dto.UpdateProfileRequest;
import com.avenir.service.ProfileService;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The logged-in user's own profile. The email comes from the token. */
@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public ProfileResponse get(Authentication auth) {
        return profileService.get(auth.getName());
    }

    // Returns a fresh token, because the token holds the name
    @PutMapping
    public LoginResponse update(Authentication auth, @Valid @RequestBody UpdateProfileRequest request) {
        return profileService.update(auth.getName(), request);
    }

    @PostMapping("/password")
    public Map<String, String> changePassword(Authentication auth,
                                              @Valid @RequestBody ChangePasswordRequest request) {
        profileService.changePassword(auth.getName(), request);
        return Map.of("message", "Password changed");
    }
}
