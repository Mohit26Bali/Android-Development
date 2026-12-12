package com.avenir.service;

import com.avenir.dto.LoginRequest;
import com.avenir.dto.LoginResponse;
import com.avenir.entity.Customer;
import com.avenir.repository.CustomerRepository;
import com.avenir.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** The login logic. */
@Service
public class AuthService {

    private final CustomerRepository customers;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(CustomerRepository customers,
                       PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.customers = customers;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    // 1. find by email  2. compare password with the hash  3. issue a token
    public LoginResponse login(LoginRequest request) {
        Customer customer = customers
                .findByEmail(request.email().trim().toLowerCase())
                .filter(c -> passwordEncoder.matches(request.password(), c.getPassword()))
                // Same message for both cases, so nobody learns which emails exist
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Invalid email or password"));

        return new LoginResponse(jwtService.generateToken(customer),
                customer.getName(), customer.getEmail(), customer.getRole().name());
    }
}
