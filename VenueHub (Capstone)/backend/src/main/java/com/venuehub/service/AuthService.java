package com.venuehub.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.venuehub.dto.request.LoginRequest;
import com.venuehub.dto.request.RegisterRequest;
import com.venuehub.dto.response.AuthResponse;
import com.venuehub.entity.AppUser;
import com.venuehub.entity.Role;
import com.venuehub.exception.FieldProblemException;
import com.venuehub.repository.AppUserRepository;
import com.venuehub.security.JwtService;

@Service
public class AuthService {

    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthService(AppUserRepository users, PasswordEncoder encoder, JwtService jwt) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    /** Sign-up step 1. Anyone can become a MEMBER; an ADMIN account can never be made here. */
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) {
            throw new FieldProblemException(HttpStatus.CONFLICT, "email", "An account with this email already exists");
        }
        AppUser user = users.save(new AppUser(request.name().trim(), email, encoder.encode(request.password()), Role.MEMBER));
        return toResponse(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        // The app is told which of the two is wrong and shows it under that field
        AppUser user = users.findByEmailIgnoreCase(request.email().trim())
                .filter(AppUser::isActive)
                .orElseThrow(() -> new FieldProblemException(HttpStatus.UNAUTHORIZED, "email",
                        "No account found with this email address"));
        if (!encoder.matches(request.password(), user.getPasswordHash())) {
            throw new FieldProblemException(HttpStatus.UNAUTHORIZED, "password", "Incorrect password. Please try again.");
        }
        return toResponse(user);
    }

    private AuthResponse toResponse(AppUser user) {
        return new AuthResponse(jwt.generateToken(user), user.getId(), user.getName(), user.getRole(), user.isOnboardingDone());
    }
}
