package com.venuehub.validation;

import java.util.List;
import java.util.Locale;

/**
 * The password rules, in one place. The app's sign-up form applies the same rules (the app's sign-up form),
 * so people see the problem before sending; the backend is the one that really enforces them.
 */
public final class PasswordPolicy {

    // Passwords people choose far too often. Checked on the letters only, so "Password@123" and "P@ssw0rd!" both match.
    private static final List<String> COMMON_WORDS = List.of(
            "password", "passw", "qwerty", "qwertyuiop", "asdfgh", "asdfghjkl", "zxcvbn", "welcome", "letmein",
            "iloveyou", "admin", "administrator", "login", "master", "monkey", "dragon", "football", "baseball",
            "cricket", "sunshine", "princess", "shadow", "superman", "batman", "secret", "changeme", "hello",
            "freedom", "whatever", "abcdef", "abcdefgh", "india", "venuehub", "test", "user", "guest", "root");

    private PasswordPolicy() {
    }

    /** The first rule the password breaks, in plain words, or null when it is fine. */
    public static String violation(String password) {
        if (password == null || password.length() < 8 || password.length() > 72) {
            return "Password must be 8 to 72 characters";
        }
        if (password.chars().anyMatch(Character::isWhitespace)) return "Password cannot contain spaces";
        if (password.chars().noneMatch(c -> c >= 'a' && c <= 'z')) return "Add a lowercase letter";
        if (password.chars().noneMatch(c -> c >= 'A' && c <= 'Z')) return "Add an uppercase letter";
        if (password.chars().noneMatch(c -> c >= '0' && c <= '9')) return "Add a number";
        if (password.chars().allMatch(c -> Character.isLetterOrDigit(c) && c < 128)) {
            return "Add a special character such as ! @ # $ %";
        }
        if (isCommon(password)) return "That password is too common. Choose something harder to guess.";
        return null;
    }

    /**
     * Common if its letters, with or without the usual look-alike swaps (@ for a, 0 for o...), are a common word,
     * or a common word with at most two letters added.
     */
    public static boolean isCommon(String password) {
        String lower = password.toLowerCase(Locale.ROOT);
        return matchesCommon(lettersOnly(lower)) || matchesCommon(lettersOnly(undoSwaps(lower)));
    }

    private static boolean matchesCommon(String core) {
        for (String word : COMMON_WORDS) {
            if (core.equals(word) || (core.startsWith(word) && core.length() - word.length() <= 2)) return true;
        }
        return false;
    }

    private static String lettersOnly(String text) {
        StringBuilder out = new StringBuilder();
        for (char c : text.toCharArray()) if (c >= 'a' && c <= 'z') out.append(c);
        return out.toString();
    }

    private static String undoSwaps(String text) {
        StringBuilder out = new StringBuilder();
        for (char c : text.toCharArray()) {
            out.append(switch (c) {
                case '@', '4' -> 'a';
                case '3' -> 'e';
                case '1', '!' -> 'i';
                case '0' -> 'o';
                case '$', '5' -> 's';
                case '7' -> 't';
                default -> c;
            });
        }
        return out.toString();
    }
}
