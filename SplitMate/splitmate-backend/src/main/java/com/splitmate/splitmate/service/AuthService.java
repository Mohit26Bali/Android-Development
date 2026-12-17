package com.splitmate.splitmate.service;

import com.splitmate.splitmate.dto.LoginRequest;
import com.splitmate.splitmate.dto.LoginResponse;
import com.splitmate.splitmate.dto.RegisterRequest;
import com.splitmate.splitmate.entity.Member;
import com.splitmate.splitmate.repository.MemberRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;

@Service
public class AuthService {

    private final MemberRepository memberRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final long expirationMs;

    public AuthService(MemberRepository memberRepository,
                       PasswordEncoder passwordEncoder,
                       JwtEncoder jwtEncoder,
                       @Value("${app.jwt.expiration-ms}") long expirationMs) {
        this.memberRepository = memberRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.expirationMs = expirationMs;
    }

    // Creates an account and signs the person in. The password has already been
    // checked by @StrongPassword on RegisterRequest.
    public LoginResponse register(RegisterRequest request) {
        String email = request.email().trim();

        if (memberRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "An account with this email already exists");
        }

        Member member = memberRepository.save(new Member(
                request.name().trim(),
                email,
                passwordEncoder.encode(request.password())));

        return new LoginResponse(createToken(member), member.getId(), member.getName(),
                member.getEmail());
    }

    public LoginResponse login(LoginRequest request) {
        Member member = memberRepository
                .findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(this::invalidLogin);

        if (member.getPasswordHash() == null
                || !passwordEncoder.matches(
                        request.password(), member.getPasswordHash())) {
            throw invalidLogin();
        }

        return new LoginResponse(
                createToken(member),
                member.getId(),
                member.getName(),
                member.getEmail());
    }

    // A signed token saying who the member is, and until when.
    // It has no group: a person can be in many, and the URL says which.
    private String createToken(Member member) {
        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(String.valueOf(member.getId()))
                .issuedAt(now)
                .expiresAt(now.plusMillis(expirationMs))
                .build();

        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();

        return jwtEncoder
                .encode(JwtEncoderParameters.from(header, claims))
                .getTokenValue();
    }

    // The same message for a wrong email and a wrong password, so nobody
    // can find out which emails are registered
    private ResponseStatusException invalidLogin() {
        return new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "Invalid email or password");
    }
}
