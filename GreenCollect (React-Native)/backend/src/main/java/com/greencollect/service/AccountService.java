package com.greencollect.service;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.greencollect.dto.request.LoginRequest;
import com.greencollect.dto.request.RegisterRequest;
import com.greencollect.dto.response.AuthResponse;
import com.greencollect.dto.response.UserResponse;
import com.greencollect.entity.AppUser;
import com.greencollect.entity.Role;
import com.greencollect.entity.Society;
import com.greencollect.exception.InvalidFieldException;
import com.greencollect.repository.AppUserRepository;
import com.greencollect.repository.SocietyRepository;
import com.greencollect.security.JwtService;
import com.greencollect.security.LoginGuard;

@Service
public class AccountService {

    private final AppUserRepository users;
    private final SocietyRepository societies;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final LoginGuard guard;
    private final Clock clock;
    // Compared against when an email is unknown, so the answer takes equally long either way
    private final String nobodysHash;

    public AccountService(AppUserRepository users, SocietyRepository societies, PasswordEncoder encoder, JwtService jwt,
                          LoginGuard guard, Clock clock) {
        this.users = users;
        this.societies = societies;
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
        Society society = societies.findById(request.societyId())
                .orElseThrow(() -> new InvalidFieldException("societyId", "Choose your society from the list"));
        AppUser user = users.saveAndFlush(new AppUser(request.name().trim(), email, encoder.encode(request.password()),
                Role.RESIDENT, society, request.home().trim(), request.contact().trim(), clock.instant()));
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
