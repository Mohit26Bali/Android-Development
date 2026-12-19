
package com.quickcart.quickcart_backend.service;

import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.quickcart.quickcart_backend.dto.AuthResponse;
import com.quickcart.quickcart_backend.dto.LoginRequest;
import com.quickcart.quickcart_backend.dto.RegisterRequest;
import com.quickcart.quickcart_backend.entity.Role;
import com.quickcart.quickcart_backend.entity.User;
import com.quickcart.quickcart_backend.repository.UserRepository;
import com.quickcart.quickcart_backend.security.JwtService;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public AuthResponse register(RegisterRequest request) {

        String email = request.email()
            .trim()
            .toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Email is already registered"
            );
        }

        User user = new User(
            request.name().trim(),
            email,
            "", // delivery addresses are saved separately, on the Addresses screen
            blankIfNull(request.phoneNumber()),
            passwordEncoder.encode(request.password()),
            Role.CUSTOMER
        );

        User savedUser = userRepository.save(user);

        return createAuthResponse(savedUser);
    }

    // The profile fields are optional at sign-up; the customer can fill them in later
    private static String blankIfNull(String value) {
        return value == null ? "" : value.trim();
    }

    public AuthResponse login(LoginRequest request) {

        String email = request.email()
            .trim()
            .toLowerCase(Locale.ROOT);

        User user = userRepository.findByEmail(email)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password"
                )
            );

        if (!user.isEnabled()
                || !passwordEncoder.matches(
                    request.password(),
                    user.getPassword())) {

            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Invalid email or password"
            );
        }

        return createAuthResponse(user);
    }

    private AuthResponse createAuthResponse(User user) {

        String token = jwtService.generateToken(user);

        return new AuthResponse(
            token,
            "Bearer",
            user.getId(),
            user.getName(),
            user.getEmail(),
            user.getRole().name()
        );
    }
}
