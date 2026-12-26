package com.venuehub.validation;

/**
 * A light check that a "house number and street" line looks like an address.
 *
 * It cannot prove an address exists (only a paid map service could), but it stops the laziest junk:
 * no letters at all ("12345678"), one repeated character ("aaaaaaaa"), or a single bare word with no number
 * ("Home"). "12 Lake View Road", "Flat 4B, Green Park" and "Gandhi Nagar" all pass.
 * The app applies the same rule (utils/address.ts) so people see the problem before sending.
 */
public final class AddressRules {

    private AddressRules() {
    }

    public static boolean looksReal(String line) {
        if (line == null) return false;
        String text = line.trim();
        if (text.chars().noneMatch(Character::isLetter)) return false;                 // needs at least one letter
        if (text.replace(" ", "").chars().distinct().count() < 3) return false;         // "aaaaaaaa", "abababab"
        boolean hasNumber = text.chars().anyMatch(Character::isDigit);
        int words = text.split("[\\s,]+").length;
        return hasNumber || words >= 2;                                                // a bare single word is not enough
    }
}
