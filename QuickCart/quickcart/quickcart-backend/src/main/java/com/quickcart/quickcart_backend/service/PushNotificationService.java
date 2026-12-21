package com.quickcart.quickcart_backend.service;

import com.quickcart.quickcart_backend.entity.CustomerPushToken;
import com.quickcart.quickcart_backend.repository.CustomerPushTokenRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

// Sends a push notification to every phone a customer is logged in on.
// The message goes to the Expo push service, which hands it to Firebase (FCM).
// A push problem is only logged: it must never break an order.
@Service
public class PushNotificationService {

    private static final Logger log =
            LoggerFactory.getLogger(PushNotificationService.class);

    private final CustomerPushTokenRepository pushTokenRepository;
    private final RestClient restClient;
    private final String expoUrl;

    public PushNotificationService(
            CustomerPushTokenRepository pushTokenRepository,
            @Value("${app.push.expo-url:https://exp.host/--/api/v2/push/send}")
            String expoUrl) {

        this.pushTokenRepository = pushTokenRepository;
        this.expoUrl = expoUrl;

        // Do not wait forever for Expo
        SimpleClientHttpRequestFactory factory =
                new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3000);
        factory.setReadTimeout(5000);
        this.restClient = RestClient.builder().requestFactory(factory).build();
    }

    public void sendToCustomer(
            Long userId,
            String title,
            String body,
            Map<String, Object> data) {

        try {
            List<CustomerPushToken> tokens =
                    pushTokenRepository.findAllByUser_IdAndActiveTrue(userId);

            if (tokens.isEmpty()) {
                return;
            }

            List<Map<String, Object>> messages = new ArrayList<>();
            for (CustomerPushToken token : tokens) {
                messages.add(Map.of(
                        "to", token.getExpoPushToken(),
                        "title", title,
                        "body", body,
                        "sound", "default",
                        "channelId", "default",
                        "priority", "high",
                        "data", data));
            }

            Map<?, ?> response = restClient.post()
                    .uri(expoUrl)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(messages)
                    .retrieve()
                    .body(Map.class);

            forgetDeadTokens(tokens, response);

        } catch (Exception e) {
            log.warn("Push notification to user {} failed: {}",
                    userId, e.getMessage());
        }
    }

    // Expo answers with one result per message, in the same order. A phone
    // that no longer has the app is marked inactive, so we stop sending to it.
    private void forgetDeadTokens(
            List<CustomerPushToken> tokens, Map<?, ?> response) {

        if (response == null || !(response.get("data") instanceof List<?> results)) {
            return;
        }

        for (int i = 0; i < results.size() && i < tokens.size(); i++) {
            if (results.get(i) instanceof Map<?, ?> result
                    && "error".equals(result.get("status"))
                    && result.get("details") instanceof Map<?, ?> details
                    && "DeviceNotRegistered".equals(details.get("error"))) {

                CustomerPushToken dead = tokens.get(i);
                dead.setActive(false);
                pushTokenRepository.save(dead);
            }
        }
    }
}
