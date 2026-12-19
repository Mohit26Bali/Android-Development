package com.avenir.service;

import com.avenir.entity.Customer;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * The "enter your password again" check that guards transfers, withdrawals,
 * deposits and loans. It shares the login lockout, so a stolen token cannot be
 * used to guess the password without limit.
 */
@Service
public class ReauthService {

    private final PasswordEncoder passwordEncoder;
    private final LoginAttemptService attempts;

    public ReauthService(PasswordEncoder passwordEncoder, LoginAttemptService attempts) {
        this.passwordEncoder = passwordEncoder;
        this.attempts = attempts;
    }

    /** Throws 403 for a wrong password, or 429 while the customer is locked out. */
    public void verify(Customer customer, String password) {
        String email = customer.getEmail();
        attempts.checkNotLocked(email);

        if (password == null || !passwordEncoder.matches(password, customer.getPassword())) {
            attempts.recordFailure(email);
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Incorrect password");
        }
        attempts.recordSuccess(email);
    }
}
