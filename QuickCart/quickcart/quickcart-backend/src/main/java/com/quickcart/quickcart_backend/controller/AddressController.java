package com.quickcart.quickcart_backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import com.quickcart.quickcart_backend.dto.AddressRequest;
import com.quickcart.quickcart_backend.dto.AddressResponse;
import com.quickcart.quickcart_backend.service.AddressService;

import jakarta.validation.Valid;

/** The logged-in customer's delivery addresses (customers only: see SecurityConfig). */
@RestController
@RequestMapping("/api/customers/addresses")
public class AddressController {

    private final AddressService addressService;

    public AddressController(AddressService addressService) {
        this.addressService = addressService;
    }

    // All saved addresses, the default first
    @GetMapping
    public ResponseEntity<List<AddressResponse>> getAddresses(
            @AuthenticationPrincipal Jwt jwt) {

        return ResponseEntity.ok(addressService.getAddresses(jwt.getSubject()));
    }

    // Add an address (201)
    @PostMapping
    public ResponseEntity<AddressResponse> addAddress(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody AddressRequest request) {

        AddressResponse response = addressService.addAddress(jwt.getSubject(), request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Change an address
    @PutMapping("/{addressId}")
    public ResponseEntity<AddressResponse> updateAddress(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long addressId,
            @Valid @RequestBody AddressRequest request) {

        return ResponseEntity.ok(
                addressService.updateAddress(jwt.getSubject(), addressId, request));
    }

    // Delete an address (204)
    @DeleteMapping("/{addressId}")
    public ResponseEntity<Void> deleteAddress(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long addressId) {

        addressService.deleteAddress(jwt.getSubject(), addressId);

        return ResponseEntity.noContent().build();
    }

    // Make this address the default
    @PatchMapping("/{addressId}/default")
    public ResponseEntity<AddressResponse> setDefaultAddress(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long addressId) {

        return ResponseEntity.ok(
                addressService.setDefaultAddress(jwt.getSubject(), addressId));
    }
}
