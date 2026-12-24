package com.foodrescue.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.foodrescue.dto.request.LoginRequest;
import com.foodrescue.dto.request.RegisterRequest;
import com.foodrescue.dto.response.AuthResponse;
import com.foodrescue.dto.response.ProfileResponse;
import com.foodrescue.entity.AppUser;
import com.foodrescue.entity.Role;
import com.foodrescue.exception.FieldProblemException;
import com.foodrescue.repository.AppUserRepository;
import com.foodrescue.repository.OrganisationRepository;
import com.foodrescue.validation.PhoneNumbers;
import com.foodrescue.security.JwtService;

@Service
public class AuthService {

    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final OrganisationRepository organisations;

    public AuthService(AppUserRepository users, PasswordEncoder encoder, JwtService jwt,
                       OrganisationRepository organisations) {
        this.organisations = organisations;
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
                encoder.encode(request.password()), request.role(), organisationId,
                PhoneNumbers.normalize(request.phone()), request.address().trim()));
        return toResponse(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        // The app tells the person which of the two is wrong, and shows it under that field
        AppUser user = users.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new FieldProblemException(HttpStatus.UNAUTHORIZED, "email",
                        "No account found with this email address"));
        if (!encoder.matches(request.password(), user.getPasswordHash())) {
            throw new FieldProblemException(HttpStatus.UNAUTHORIZED, "password", "Incorrect password. Please try again.");
        }
        return toResponse(user);
    }

    /** The logged-in user's own details (Profile screen). */
    @Transactional(readOnly = true)
    public ProfileResponse profile(Long userId) {
        AppUser user = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
        String organisationName = user.getOrganisationId() == null ? null
                : organisations.findById(user.getOrganisationId()).map(o -> o.getName()).orElse(null);
        return ProfileResponse.from(user, organisationName);
    }

    private AuthResponse toResponse(AppUser user) {
        return new AuthResponse(jwt.generateToken(user), user.getId(), user.getName(),
                user.getRole(), user.getOrganisationId());
    }
}
