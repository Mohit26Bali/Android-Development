package com.venuehub.payment;

import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

/**
 * Razorpay (https://razorpay.com). With test keys no real money moves; with live keys it does.
 *
 * Linked to: PaymentConfig (chosen when app.payments.provider=razorpay), PaymentService.
 * How a payment works: we create an ORDER on Razorpay's server (amount fixed by us, never by the phone); the member pays
 * on Razorpay's own checkout page; Razorpay then gives the page a payment id and a SIGNATURE, an HMAC-SHA256 of
 * "orderId|paymentId" made with our secret. We recompute it here, so nobody can claim a payment that did not happen.
 * The secret stays on the server: it is only read from an environment variable and is never logged or sent out.
 */
public class RazorpayGateway implements PaymentGateway {

    private static final String API = "https://api.razorpay.com/v1";

    private final String keyId;
    private final String keySecret;
    private final RestClient client;

    public RazorpayGateway(String keyId, String keySecret) {
        this.keyId = keyId;
        this.keySecret = keySecret;
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(15));
        String basic = Base64.getEncoder().encodeToString((keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));
        this.client = RestClient.builder().requestFactory(factory).baseUrl(API)
                .defaultHeader("Authorization", "Basic " + basic).build();
    }

    @Override
    public String name() { return "razorpay"; }

    @Override
    public String publicKey() { return keyId; }

    @Override
    @SuppressWarnings("unchecked")
    public String createOrder(String receipt, long amountPaise) {
        try {
            Map<String, Object> order = client.post().uri("/orders").contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("amount", amountPaise, "currency", "INR", "receipt", receipt))
                    .retrieve().body(Map.class);
            if (order == null || order.get("id") == null) throw unavailable();
            return order.get("id").toString();
        } catch (RestClientException e) {
            throw unavailable();
        }
    }

    @Override
    public boolean verifySignature(String orderId, String paymentId, String signature) {
        if (orderId == null || paymentId == null || signature == null) return false;
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(keySecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String expected = HexFormat.of().formatHex(mac.doFinal((orderId + "|" + paymentId).getBytes(StandardCharsets.UTF_8)));
            // constant-time comparison, so the answer does not leak how many characters matched
            return MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), signature.toLowerCase().getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException | InvalidKeyException e) {
            return false;
        }
    }

    @Override
    public void refund(String paymentId, long amountPaise) {
        try {
            client.post().uri("/payments/{id}/refund", paymentId).contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("amount", amountPaise)).retrieve().toBodilessEntity();
        } catch (RestClientException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The refund could not be processed. Please try again in a moment.");
        }
    }

    private static ResponseStatusException unavailable() {
        return new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The payment service is not reachable right now. Please try again in a moment.");
    }
}
