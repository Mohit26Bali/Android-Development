package com.campusconnect.service;

import java.security.SecureRandom;
import java.util.Locale;

import org.springframework.stereotype.Component;

/** Random references and codes. */
@Component
public class Keys {

    // Without 0, O, 1, I and L, which look alike when read aloud or written down
    private static final String LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

    private final SecureRandom random = new SecureRandom();

    /** prefix LF for a post, CL for a claim. */
    String reference(String prefix) {
        StringBuilder s = new StringBuilder(prefix).append('-');
        for (int i = 0; i < 8; i++) {
            s.append(LETTERS.charAt(random.nextInt(LETTERS.length())));
        }
        return s.toString();
    }

    String pickupCode() {
        return "%06d".formatted(random.nextInt(1_000_000));
    }

    static String clean(String reference) {
        return reference == null ? "" : reference.trim().toUpperCase(Locale.ROOT);
    }
}
