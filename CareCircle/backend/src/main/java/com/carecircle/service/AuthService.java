package com.carecircle.service;

import com.carecircle.dto.*;
import com.carecircle.entity.HouseholdMember;
import com.carecircle.exception.*;
import com.carecircle.repository.HouseholdMemberRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Sign-in is "pick yourself, then enter your 4-digit PIN". A 4-digit PIN is guessable by brute force, so wrong attempts are
 * counted per member: 5 wrong PINs lock that member for 2 minutes (HTTP 429). The counters live in memory, which is fine for a
 * single-instance prototype.
 */
@Service
@Transactional
public class AuthService {
    private static final int MAX_FAILURES = 5;
    private static final Duration LOCK = Duration.ofMinutes(2);

    private record Attempts(int failures, Instant lockedUntil) {}
    private final Map<Long, Attempts> attempts = new ConcurrentHashMap<>();

    private final HouseholdMemberRepository members;
    private final PasswordEncoder encoder;
    private final JwtEncoder jwtEncoder;
    private final Duration lifetime;

    public AuthService(HouseholdMemberRepository members, PasswordEncoder encoder, JwtEncoder jwtEncoder, @Value("${app.jwt.expiration-hours:12}") long hours) {
        this.members = members;
        this.encoder = encoder;
        this.jwtEncoder = jwtEncoder;
        this.lifetime = Duration.ofHours(hours);
    }

    @Transactional(readOnly = true)
    public List<ProfileResponse> profiles() { return members.findAllByOrderByIdAsc().stream().map(ProfileResponse::of).toList(); }

    public AuthResponse login(LoginRequest r) {
        Instant now = Instant.now();
        Attempts a = attempts.get(r.memberId());
        if (a != null && a.lockedUntil() != null && a.lockedUntil().isAfter(now)) {
            long secs = Math.max(1, Duration.between(now, a.lockedUntil()).toSeconds());
            long mins = (secs + 59) / 60; // round UP so "119 s left" reads as 2 minutes, not 3
            throw new TooManyRequestsException("Too many wrong PINs. Try again in " + (secs > 60 ? mins + " minutes" : secs + " seconds"));
        }
        HouseholdMember m = members.findById(r.memberId()).orElseThrow(() -> new UnauthorizedException("Invalid member or PIN"));
        if (!encoder.matches(r.pin(), m.getPinHash())) {
            int failures = (a == null || a.lockedUntil() != null ? 0 : a.failures()) + 1;
            if (failures >= MAX_FAILURES) {
                attempts.put(m.getId(), new Attempts(0, now.plus(LOCK)));
                throw new TooManyRequestsException("Too many wrong PINs. Try again in 2 minutes");
            }
            attempts.put(m.getId(), new Attempts(failures, null));
            throw new UnauthorizedException("Wrong PIN. " + (MAX_FAILURES - failures) + " attempt" + (MAX_FAILURES - failures == 1 ? "" : "s") + " left");
        }
        attempts.remove(m.getId()); // success resets the counter
        return tokenFor(m);
    }

    @Transactional(readOnly = true)
    public ProfileResponse me(Long id) {
        return ProfileResponse.of(members.findById(id).orElseThrow(() -> new UnauthorizedException("Member no longer exists")));
    }

    /** Signs a JWT: subject = member id. Permissions (adult or not) are re-read from the database on every call, never trusted from the token. */
    private AuthResponse tokenFor(HouseholdMember m) {
        Instant now = Instant.now();
        Instant exp = now.plus(lifetime);
        JwtClaimsSet claims = JwtClaimsSet.builder().subject(String.valueOf(m.getId())).claim("name", m.getName()).issuedAt(now).expiresAt(exp).build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new AuthResponse(token, exp, ProfileResponse.of(m));
    }
}
