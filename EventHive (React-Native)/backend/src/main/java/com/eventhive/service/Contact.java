package com.eventhive.service;

import java.util.Locale;
import java.util.regex.Pattern;

import com.eventhive.exception.InvalidFieldException;

/** An email address or a phone number. key: the same for every way of writing it. */
public record Contact(String text, String key) {

    private static final Pattern EMAIL = Pattern.compile("[^\\s@]+@[^\\s@]+\\.[^\\s@]+");
    private static final Pattern PHONE = Pattern.compile("\\+?[0-9 ()-]{7,20}");
    private static final int PHONE_DIGITS = 10; // without a country code or a leading 0

    public static Contact of(String input) {
        String text = input.trim();
        if (EMAIL.matcher(text).matches()) {
            return new Contact(text, text.toLowerCase(Locale.ROOT));
        }
        String digits = text.replaceAll("\\D", "");
        if (!PHONE.matcher(text).matches() || digits.length() < 7) {
            throw new InvalidFieldException("contact", "Enter an email address or a phone number");
        }
        return new Contact(text, digits.substring(Math.max(0, digits.length() - PHONE_DIGITS)));
    }
}
