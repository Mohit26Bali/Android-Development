package com.quickcart.quickcart_backend.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.regex.Pattern;
import java.util.LinkedHashMap;
import java.util.Map;

// Talks to Razorpay. The two keys come ONLY from environment variables
// (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET). The secret is never logged,
// never sent to the app, and never written in a file of this project.
@Component
public class RazorpayGateway {

    private static final Logger log = LoggerFactory.getLogger(RazorpayGateway.class);

    // Razorpay order ids look like order_Abc123XYZ
    private static final Pattern ORDER_ID = Pattern.compile("order_[A-Za-z0-9]{6,40}");

    // What Razorpay says about one payment
    public record GatewayPayment(String id, String status, long amountPaise, String currency) {
    }

    private final RestClient restClient;
    private final String keyId;
    private final String keySecret;
    private final String webhookSecret;
    private final String baseUrl;

    public RazorpayGateway(
            @Value("${app.razorpay.key-id:}") String keyId,
            @Value("${app.razorpay.key-secret:}") String keySecret,
            @Value("${app.razorpay.webhook-secret:}") String webhookSecret,
            @Value("${app.razorpay.base-url:https://api.razorpay.com/v1}") String baseUrl) {

        this.keyId = keyId.trim();
        this.keySecret = keySecret.trim();
        this.webhookSecret = webhookSecret.trim();
        this.baseUrl = baseUrl;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5000);
        factory.setReadTimeout(15000);
        this.restClient = RestClient.builder().requestFactory(factory).build();
    }

    public boolean isConfigured() {
        return !keyId.isBlank() && !keySecret.isBlank();
    }

    public boolean isWebhookConfigured() {
        return !webhookSecret.isBlank();
    }

    // The PUBLIC key. Safe to give to the app.
    public String keyId() {
        return keyId;
    }

    // Asks Razorpay to open a payment of this amount. Returns Razorpay's order id.
    public String createOrder(long amountPaise, String receipt) {

        if (!isConfigured()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Online payments are not set up yet");
        }

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("amount", amountPaise);
        body.put("currency", "INR");
        body.put("receipt", receipt);

        String basic = Base64.getEncoder().encodeToString(
                (keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));

        try {
            Map<?, ?> response = restClient.post()
                    .uri(baseUrl + "/orders")
                    .header(HttpHeaders.AUTHORIZATION, "Basic " + basic)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(Map.class);

            if (response != null && response.get("id") instanceof String id
                    && !id.isBlank()) {
                return id;
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "The payment service sent an answer we could not read");

        } catch (RestClientResponseException e) {
            // Only the status code is logged: never the keys or the body
            log.warn("Razorpay answered HTTP {}", e.getStatusCode().value());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "The payment service did not accept the request");
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            log.warn("Razorpay call failed: {}", e.getClass().getSimpleName());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "The payment service is not available right now");
        }
    }

    // Asks Razorpay which payments were made for one of our payment orders.
    // This is the source of truth when the app or the webhook never told us.
    // It never throws: if Razorpay cannot be reached, the answer is "none known".
    public List<GatewayPayment> fetchOrderPayments(String razorpayOrderId) {

        List<GatewayPayment> payments = new ArrayList<>();

        if (!isConfigured() || razorpayOrderId == null
                || !ORDER_ID.matcher(razorpayOrderId).matches()) {
            return payments;
        }

        String basic = Base64.getEncoder().encodeToString(
                (keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));

        try {
            Map<?, ?> response = restClient.get()
                    .uri(baseUrl + "/orders/" + razorpayOrderId + "/payments")
                    .header(HttpHeaders.AUTHORIZATION, "Basic " + basic)
                    .retrieve()
                    .body(Map.class);

            if (response != null && response.get("items") instanceof List<?> items) {
                for (Object item : items) {
                    if (item instanceof Map<?, ?> m
                            && m.get("id") instanceof String id
                            && m.get("status") instanceof String status
                            && m.get("amount") instanceof Number amount) {
                        payments.add(new GatewayPayment(
                                id, status, amount.longValue(),
                                String.valueOf(m.get("currency"))));
                    }
                }
            }
        } catch (Exception e) {
            // Only the kind of problem is logged: never the keys or the body
            log.warn("Could not ask Razorpay about a payment: {}",
                    e.getClass().getSimpleName());
        }
        return payments;
    }

    // Razorpay signs "razorpayOrderId|razorpayPaymentId" with our secret.
    // Only someone who knows the secret can produce a matching signature.
    public boolean verifyPaymentSignature(
            String razorpayOrderId, String razorpayPaymentId, String signature) {

        if (!isConfigured() || signature == null) {
            return false;
        }
        String expected = hmacHex(keySecret, razorpayOrderId + "|" + razorpayPaymentId);
        return sameText(expected, signature.trim());
    }

    // A webhook is signed with the separate webhook secret
    public boolean verifyWebhookSignature(String rawBody, String signature) {

        if (!isWebhookConfigured() || signature == null) {
            return false;
        }
        return sameText(hmacHex(webhookSecret, rawBody), signature.trim());
    }

    static String hmacHex(String secret, String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(
                    secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(raw.length * 2);
            for (byte b : raw) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception e) {
            throw new IllegalStateException("Could not sign", e);
        }
    }

    // Compares without stopping at the first difference (so timing leaks nothing)
    private static boolean sameText(String a, String b) {
        return MessageDigest.isEqual(
                a.getBytes(StandardCharsets.UTF_8),
                b.getBytes(StandardCharsets.UTF_8));
    }
}
