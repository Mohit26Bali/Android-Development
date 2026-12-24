package com.campusconnect.service;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.campusconnect.dto.request.LoginRequest;
import com.campusconnect.dto.request.RegisterRequest;
import com.campusconnect.dto.response.AuthResponse;
import com.campusconnect.dto.response.UserResponse;
import com.campusconnect.entity.AppUser;
import com.campusconnect.entity.Role;
import com.campusconnect.exception.InvalidFieldException;
import com.campusconnect.repository.AppUserRepository;
import com.campusconnect.security.JwtService;
import com.campusconnect.security.LoginGuard;

@Service
public class AccountService {

    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final LoginGuard guard;
    private final Clock clock;
    // Compared against when an email is unknown, so the answer takes equally long either way
    private final String nobodysHash;

    public AccountService(AppUserRepository users, PasswordEncoder encoder, JwtService jwt,
                          LoginGuard guard, Clock clock) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
        this.guard = guard;
        this.clock = clock;
        this.nobodysHash = encoder.encode("nobody has this password");
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = clean(request.email());
        if (users.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This email already has an account. Please sign in.");
        }
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new InvalidFieldException("password", "This password is too long");
        }
        AppUser user = users.saveAndFlush(new AppUser(request.name().trim(), email, encoder.encode(request.password()),
                Role.MEMBER, request.contact().trim(), clock.instant()));
        return new AuthResponse(jwt.tokenFor(user), UserResponse.from(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = clean(request.email());
        guard.check(email);
        AppUser user = users.findByEmail(email).orElse(null);
        boolean right = encoder.matches(request.password(), user == null ? nobodysHash : user.getPasswordHash());
        if (user == null || !right) {
            guard.failed(email);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Wrong email or password");
        }
        guard.succeeded(email);
        return new AuthResponse(jwt.tokenFor(user), UserResponse.from(user));
    }

    @Transactional(readOnly = true)
    public UserResponse me(Long userId) {
        return UserResponse.from(require(userId));
    }

    /** Null for a guest. */
    AppUser find(Long userId) {
        return userId == null ? null : require(userId);
    }

    /** 401 rather than 404: a token for a deleted account must sign the phone out. */
    AppUser require(Long userId) {
        return users.findById(userId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.UNAUTHORIZED, "This account no longer exists. Please sign in again."));
    }

    private static String clean(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
