package com.fixit.service;

import com.fixit.dto.*;
import com.fixit.entity.AppUser;
import com.fixit.entity.Role;
import com.fixit.exception.*;
import com.fixit.repository.AppUserRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.Set;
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

    public AuthService(AppUserRepository users, PasswordEncoder encoder, JwtEncoder jwtEncoder, @Value("${app.jwt.expiration-hours:12}") long hours) {
        this.users = users;
        this.encoder = encoder;
        this.jwtEncoder = jwtEncoder;
        this.lifetime = Duration.ofHours(hours);
    }

    public AuthResponse register(RegisterRequest r) {
        String email = r.email().trim().toLowerCase();
        if (users.existsByEmail(email)) throw new ConflictException("An account with this email already exists");
        AppUser u = users.save(new AppUser(r.name().trim(), email, r.flat().trim().toUpperCase(), Set.of(Role.RESIDENT), encoder.encode(r.password())));
        return tokenFor(u, Role.RESIDENT);
    }

    public AuthResponse login(LoginRequest r) {
        // Same message for "no such user" and "wrong password" so attackers cannot probe which emails exist.
        AppUser u = users.findByEmail(r.email().trim().toLowerCase())
                .filter(x -> encoder.matches(r.password(), x.getPasswordHash()))
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));
        return tokenFor(u, u.defaultRole());
    }

    /**
     * The brief's "demo role toggle", done safely: the account asks for a token acting as another role and the server
     * grants it ONLY if the account really holds that role. A normal resident gets 403.
     */
    public AuthResponse switchRole(Long userId, Role target) {
        AppUser u = users.findById(userId).orElseThrow(() -> new UnauthorizedException("Account no longer exists"));
        if (!u.hasRole(target)) throw new ForbiddenException("This account cannot act as a " + target.name().toLowerCase());
        return tokenFor(u, target);
    }

    @Transactional(readOnly = true)
    public AuthResponse.UserInfo me(Long id, Role activeRole) {
        AppUser u = users.findById(id).orElseThrow(() -> new UnauthorizedException("Account no longer exists"));
        return info(u, activeRole);
    }

    private AuthResponse.UserInfo info(AppUser u, Role active) {
        return new AuthResponse.UserInfo(u.getId(), u.getName(), u.getEmail(), u.getFlat(), active.name(), u.roleSet().stream().map(Enum::name).toList());
    }

    /** Signs a JWT: subject = user id, `role` = the ACTIVE role. Every authorization check reads this claim. */
    private AuthResponse tokenFor(AppUser u, Role active) {
        Instant now = Instant.now();
        Instant exp = now.plus(lifetime);
        JwtClaimsSet claims = JwtClaimsSet.builder().subject(String.valueOf(u.getId())).claim("name", u.getName()).claim("role", active.name())
                .issuedAt(now).expiresAt(exp).build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new AuthResponse(token, exp, info(u, active));
    }
}
