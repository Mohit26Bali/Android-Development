package com.venuehub.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.venuehub.config.BookingProperties;
import com.venuehub.dto.response.SettingsResponse;
import com.venuehub.payment.PaymentProperties;

/**
 * Tells the app the booking rules (cancellation cutoff, slot length, booking limit, timezone).
 * The values come from application.properties, so changing a rule there changes what the app says too.
 */
@RestController
@RequestMapping("/api/v1/settings")
public class SettingsController {

    private final BookingProperties rules;
    private final PaymentProperties payments;

    public SettingsController(BookingProperties rules, PaymentProperties payments) {
        this.payments = payments;
        this.rules = rules;
    }

    @GetMapping
    public SettingsResponse settings() {
        return new SettingsResponse(rules.zone().getId(), rules.cancellationCutoffHours(), rules.slotMinutes(),
                rules.maxActiveBookings(), payments.enabled(), payments.provider(), payments.holdSeconds(), rules.slotDaysAhead());
    }
}
