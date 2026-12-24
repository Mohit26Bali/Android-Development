package com.foodrescue.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.foodrescue.dto.request.LoginRequest;
import com.foodrescue.dto.request.RegisterRequest;
import com.foodrescue.dto.response.AuthResponse;
import com.foodrescue.entity.AppUser;
import com.foodrescue.entity.Role;
import com.foodrescue.repository.AppUserRepository;
import com.foodrescue.security.JwtService;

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

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        // The operator is a demo account made by the seeder, never by sign-up
        if (request.role() == Role.OPERATOR) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Role OPERATOR cannot be registered");
        }
        if (request.role() == Role.ORGANISATION && request.organisationId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "organisationId is required for an ORGANISATION user");
        }
        String email = request.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
        }
        Long organisationId = request.role() == Role.ORGANISATION ? request.organisationId() : null;
        AppUser user = users.save(new AppUser(request.name().trim(), email,
                encoder.encode(request.password()), request.role(), organisationId));
        return toResponse(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        AppUser user = users.findByEmailIgnoreCase(request.email().trim())
                .filter(u -> encoder.matches(request.password(), u.getPasswordHash()))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Wrong email or password"));
        return toResponse(user);
    }

    private AuthResponse toResponse(AppUser user) {
        return new AuthResponse(jwt.generateToken(user), user.getId(), user.getName(),
                user.getRole(), user.getOrganisationId());
    }
}
