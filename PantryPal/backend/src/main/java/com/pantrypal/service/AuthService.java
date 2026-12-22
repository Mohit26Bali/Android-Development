package com.pantrypal.service;

import com.pantrypal.dto.*;
import com.pantrypal.entity.AppUser;
import com.pantrypal.exception.*;
import com.pantrypal.repository.AppUserRepository;
import java.time.Duration;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AuthService {
    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final JwtEncoder jwtEncoder;
    private final Duration lifetime;

    public AuthService(AppUserRepository users, PasswordEncoder encoder, JwtEncoder jwtEncoder,
                       @Value("${app.jwt.expiration-hours:12}") long hours) {
        this.users = users;
        this.encoder = encoder;
        this.jwtEncoder = jwtEncoder;
        this.lifetime = Duration.ofHours(hours);
    }

    public AuthResponse register(RegisterRequest r) {
        String email = r.email().trim().toLowerCase();
        if (users.existsByEmail(email)) throw new ConflictException("An account with this email already exists");
        AppUser u = users.save(new AppUser(r.name().trim(), email, encoder.encode(r.password())));
        return tokenFor(u);
    }

    public AuthResponse login(LoginRequest r) {
        // The same message for "no such user" and "wrong password" so attackers cannot probe which emails exist.
        AppUser u = users.findByEmail(r.email().trim().toLowerCase())
                .filter(x -> encoder.matches(r.password(), x.getPasswordHash()))
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));
        return tokenFor(u);
    }

    @Transactional(readOnly = true)
    public AuthResponse.UserInfo me(Long id) {
        AppUser u = users.findById(id).orElseThrow(() -> new UnauthorizedException("Account no longer exists"));
        return new AuthResponse.UserInfo(u.getId(), u.getName(), u.getEmail());
    }

    /** Signs a JWT: subject = user id, plus name/email claims, valid for `lifetime`. */
    private AuthResponse tokenFor(AppUser u) {
        Instant now = Instant.now();
        Instant exp = now.plus(lifetime);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(String.valueOf(u.getId()))
                .claim("name", u.getName())
                .claim("email", u.getEmail())
                .issuedAt(now)
                .expiresAt(exp)
                .build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new AuthResponse(token, exp, new AuthResponse.UserInfo(u.getId(), u.getName(), u.getEmail()));
    }
}
