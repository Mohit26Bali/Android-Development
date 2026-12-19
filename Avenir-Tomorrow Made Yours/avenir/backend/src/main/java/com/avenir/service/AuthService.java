package com.avenir.service;

import com.avenir.dto.LoginRequest;
import com.avenir.dto.LoginResponse;
import com.avenir.dto.RegisterRequest;
import com.avenir.entity.Account;
import com.avenir.entity.Notification;
import org.springframework.transaction.annotation.Transactional;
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
    private final AccountService accountService;
    private final NotificationService notifier;
    private final LoginAttemptService attempts;

    public AuthService(CustomerRepository customers,
                       PasswordEncoder passwordEncoder, JwtService jwtService,
                       AccountService accountService, NotificationService notifier,
                       LoginAttemptService attempts) {
        this.attempts = attempts;
        this.notifier = notifier;
        this.accountService = accountService;
        this.customers = customers;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    // Sign up: a new CUSTOMER with a first savings account, logged in straight away
    @Transactional
    public LoginResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (customers.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "An account with this email already exists");
        }

        Customer customer = new Customer(request.name().trim(), email,
                passwordEncoder.encode(request.password()), Customer.Role.CUSTOMER);
        if (request.phone() != null && !request.phone().isBlank()) {
            customer.setPhone(request.phone().trim());
        }
        customer = customers.save(customer);
        accountService.openFirstAccount(email, Account.Type.SAVINGS);
        notifier.send(customer, Notification.Type.INFO, "Welcome to Avenir",
                "Your savings account is open. Add money to get started.");

        return new LoginResponse(jwtService.generateToken(customer),
                customer.getName(), customer.getEmail(), customer.getRole().name());
    }

    // 1. find by email  2. compare password with the hash  3. issue a token
    public LoginResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        attempts.checkNotLocked(email);

        Customer customer = customers
                .findByEmail(email)
                .filter(c -> passwordEncoder.matches(request.password(), c.getPassword()))
                // Same message for both cases, so nobody learns which emails exist
                .orElseThrow(() -> {
                    attempts.recordFailure(email);
                    return new ResponseStatusException(
                            HttpStatus.UNAUTHORIZED, "Invalid email or password");
                });
        attempts.recordSuccess(email);

        return new LoginResponse(jwtService.generateToken(customer),
                customer.getName(), customer.getEmail(), customer.getRole().name());
    }
}
