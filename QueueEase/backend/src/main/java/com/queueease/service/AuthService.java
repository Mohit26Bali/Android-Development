package com.queueease.service;

import com.queueease.dto.*;
import com.queueease.entity.AppUser;
import com.queueease.exception.*;
import com.queueease.repository.AppUserRepository;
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
        if (users.existsByMobile(r.mobile())) throw new ConflictException("An account with this mobile number already exists");
        AppUser u = users.save(new AppUser(r.name().trim(), r.mobile(), encoder.encode(r.password())));
        return tokenFor(u);
    }

    public AuthResponse login(LoginRequest r) {
        // Same message for "no such user" and "wrong password" so attackers cannot probe which numbers are registered.
        AppUser u = users.findByMobile(r.mobile().trim())
                .filter(x -> encoder.matches(r.password(), x.getPasswordHash()))
                .orElseThrow(() -> new UnauthorizedException("Invalid mobile number or password"));
        return tokenFor(u);
    }

    @Transactional(readOnly = true)
    public AuthResponse.UserInfo me(Long id) {
        AppUser u = users.findById(id).orElseThrow(() -> new UnauthorizedException("Account no longer exists"));
        return new AuthResponse.UserInfo(u.getId(), u.getName(), u.getMobile());
    }

    /** Signs a JWT: subject = user id, plus name/mobile claims, valid for `lifetime`. */
    private AuthResponse tokenFor(AppUser u) {
        Instant now = Instant.now();
        Instant exp = now.plus(lifetime);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(String.valueOf(u.getId())).claim("name", u.getName()).claim("mobile", u.getMobile())
                .issuedAt(now).expiresAt(exp).build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new AuthResponse(token, exp, new AuthResponse.UserInfo(u.getId(), u.getName(), u.getMobile()));
    }
}
