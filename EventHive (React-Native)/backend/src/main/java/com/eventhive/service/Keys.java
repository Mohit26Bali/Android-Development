package com.eventhive.service;

import java.security.SecureRandom;

import org.springframework.stereotype.Component;

/** Random registration references. */
@Component
public class Keys {

    // Without 0, O, 1, I and L, which look alike when read aloud or written down
    private static final String LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

    private final SecureRandom random = new SecureRandom();

    public String reference() {
        StringBuilder s = new StringBuilder("EH-");
        for (int i = 0; i < 8; i++) {
            s.append(LETTERS.charAt(random.nextInt(LETTERS.length())));
        }
        return s.toString();
    }

}
