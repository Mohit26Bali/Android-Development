
package com.quickcart.quickcart_backend.service;

import com.quickcart.quickcart_backend.dto.PushTokenRequest;
import com.quickcart.quickcart_backend.dto.PushTokenResponse;
import com.quickcart.quickcart_backend.entity.CustomerPushToken;
import com.quickcart.quickcart_backend.entity.Role;
import com.quickcart.quickcart_backend.entity.User;
import com.quickcart.quickcart_backend.repository.CustomerPushTokenRepository;
import com.quickcart.quickcart_backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PushTokenService {

    private final CustomerPushTokenRepository pushTokenRepository;
    private final UserRepository userRepository;

    public PushTokenService(
            CustomerPushTokenRepository pushTokenRepository,
            UserRepository userRepository) {

        this.pushTokenRepository = pushTokenRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public PushTokenResponse registerToken(
            String email,
            PushTokenRequest request) {

        // 1. Identify the authenticated customer.
        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "User not found"));

        // 2. Only customers can register customer push tokens.
        if (user.getRole() != Role.CUSTOMER) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only customers can register push tokens");
        }

        // 3. Check whether this device token already exists.
        CustomerPushToken pushToken =
                pushTokenRepository
                        .findByExpoPushToken(request.expoPushToken())
                        .orElseGet(CustomerPushToken::new);

        // 4. Associate the token with the authenticated customer.
        pushToken.setUser(user);
        pushToken.setExpoPushToken(request.expoPushToken());
        pushToken.setDevicePlatform(request.devicePlatform());
        pushToken.setActive(true);

        // 5. Persist the token.
        CustomerPushToken savedToken =
                pushTokenRepository.save(pushToken);

        // 6. Return a response DTO.
        return new PushTokenResponse(
                savedToken.getId(),
                savedToken.getDevicePlatform(),
                savedToken.isActive(),
                savedToken.getCreatedAt(),
                savedToken.getUpdatedAt()
        );
    }

    @Transactional
    public void deactivateToken(String email, String expoPushToken) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "User not found"));

        CustomerPushToken pushToken =
                pushTokenRepository
                        .findByExpoPushToken(expoPushToken)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Push token not found"));

        // A customer can deactivate only their own device token.
        if (!pushToken.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot deactivate another customer's token");
        }

        pushToken.setActive(false);
        pushTokenRepository.save(pushToken);
    }
}
