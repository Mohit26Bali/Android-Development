package com.quickcart.quickcart_backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import com.quickcart.quickcart_backend.dto.CustomerProfileResponse;
import com.quickcart.quickcart_backend.dto.UpdateProfileRequest;
import com.quickcart.quickcart_backend.service.CustomerService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    // GET /api/customers/profile
    @GetMapping("/profile")
    public ResponseEntity<CustomerProfileResponse> getProfile(
            @AuthenticationPrincipal Jwt jwt) {

        String email = jwt.getSubject();

        return ResponseEntity.ok(
                customerService.getProfile(email));
    }

    // PUT /api/customers/profile
    @PutMapping("/profile")
    public ResponseEntity<CustomerProfileResponse> updateProfile(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody UpdateProfileRequest request) {

        String email = jwt.getSubject();

        return ResponseEntity.ok(
                customerService.updateProfile(email, request));
    }
}
