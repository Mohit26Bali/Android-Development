package com.foodrescue.validation;

/** Indian mobile numbers: 10 digits starting with 6, 7, 8 or 9. People may type spaces, dashes, +91 or a leading 0. */
public final class PhoneNumbers {

    private PhoneNumbers() {
    }

    /** The 10 digits, or null when the text is not a valid mobile number. */
    public static String normalize(String text) {
        if (text == null) return null;
        String digits = text.trim().replaceAll("[\\s\\-().]", "");
        if (digits.startsWith("+91")) digits = digits.substring(3);
        else if (digits.startsWith("91") && digits.length() == 12) digits = digits.substring(2);
        else if (digits.startsWith("0") && digits.length() == 11) digits = digits.substring(1);
        return digits.matches("[6-9]\\d{9}") ? digits : null;
    }
}
