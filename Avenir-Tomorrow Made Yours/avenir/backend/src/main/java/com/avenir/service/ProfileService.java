package com.avenir.service;

import com.avenir.dto.ChangePasswordRequest;
import com.avenir.dto.LoginResponse;
import com.avenir.dto.ProfileResponse;
import com.avenir.dto.UpdateProfileRequest;
import com.avenir.entity.Customer;
import com.avenir.entity.Notification;
import com.avenir.repository.CustomerRepository;
import com.avenir.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Reads and changes the logged-in customer's own details. */
@Service
@Transactional(readOnly = true)
public class ProfileService {

    private final CustomerRepository customers;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final NotificationService notifier;

    public ProfileService(CustomerRepository customers,
                          PasswordEncoder passwordEncoder, JwtService jwtService,
                          NotificationService notifier) {
        this.notifier = notifier;
        this.customers = customers;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public ProfileResponse get(String email) {
        return ProfileResponse.from(find(email));
    }

    // The token carries the name, so a new token is returned with the change
    @Transactional
    public LoginResponse update(String email, UpdateProfileRequest request) {
        Customer customer = find(email);
        customer.setName(request.name().trim());
        String phone = request.phone() == null ? "" : request.phone().trim();
        customer.setPhone(phone.isEmpty() ? null : phone);

        return new LoginResponse(jwtService.generateToken(customer),
                customer.getName(), customer.getEmail(), customer.getRole().name());
    }

    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {
        Customer customer = find(email);

        if (!passwordEncoder.matches(request.currentPassword(), customer.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Your current password is not correct");
        }
        if (request.currentPassword().equals(request.newPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Choose a password you have not used just now");
        }
        customer.setPassword(passwordEncoder.encode(request.newPassword()));
        notifier.send(customer, Notification.Type.SECURITY, "Password changed",
                "Your password was changed. If this was not you, contact the bank at once.");
    }

    private Customer find(String email) {
        return customers.findByEmail(email).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found"));
    }
}
