package com.quickcart.quickcart_backend.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.quickcart.quickcart_backend.dto.CustomerProfileResponse;
import com.quickcart.quickcart_backend.dto.UpdateProfileRequest;
import com.quickcart.quickcart_backend.entity.Role;
import com.quickcart.quickcart_backend.entity.User;
import com.quickcart.quickcart_backend.repository.UserRepository;

@Service
@Transactional
public class CustomerService {

    private final UserRepository userRepository;

    public CustomerService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    // Retrieve the authenticated customer
    private User getCustomer(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Customer not found"));

        if (user.getRole() != Role.CUSTOMER) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only customers can access this profile");
        }

        return user;
    }

    // Convert User entity to safe profile response
    private CustomerProfileResponse toProfileResponse(User user) {

        return new CustomerProfileResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhoneNumber(),
                user.getRole().name());
    }

    // GET CUSTOMER PROFILE
    @Transactional(readOnly = true)
    public CustomerProfileResponse getProfile(String email) {

        User user = getCustomer(email);

        return toProfileResponse(user);
    }

    // UPDATE CUSTOMER PROFILE
    public CustomerProfileResponse updateProfile(
            String email,
            UpdateProfileRequest request) {

        User user = getCustomer(email);

        user.setName(request.name().trim());
        user.setPhoneNumber(request.phoneNumber().trim());

        User updatedUser = userRepository.save(user);

        return toProfileResponse(updatedUser);
    }
}
