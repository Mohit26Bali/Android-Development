package com.venuehub.payment;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Picks the payment provider from settings. "demo" is the default. "razorpay" needs RAZORPAY_KEY_ID and
 * RAZORPAY_KEY_SECRET; if they are missing the app refuses to start with a clear message, instead of failing at
 * the first payment.
 */
@Configuration
public class PaymentConfig {

    @Bean
    PaymentGateway paymentGateway(PaymentProperties properties) {
        return switch (properties.provider()) {
            case "demo" -> new DemoGateway();
            case "razorpay" -> {
                if (properties.razorpayKeyId().isBlank() || properties.razorpayKeySecret().isBlank()) {
                    throw new IllegalStateException(
                            "app.payments.provider=razorpay needs the RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET environment variables");
                }
                yield new RazorpayGateway(properties.razorpayKeyId(), properties.razorpayKeySecret());
            }
            default -> throw new IllegalStateException("app.payments.provider must be demo or razorpay, not " + properties.provider());
        };
    }
}
