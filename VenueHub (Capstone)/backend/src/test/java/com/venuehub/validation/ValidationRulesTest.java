package com.venuehub.validation;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** The pure rules: phone numbers, password strength and address plausibility. (No Spring needed: these are plain functions.) */
class ValidationRulesTest {

    @Test
    @DisplayName("phone numbers: spaces, +91, 91 and a leading 0 are accepted; anything else is not")
    void phoneNumbers() {
        assertThat(PhoneNumbers.normalize("98765 43210")).isEqualTo("9876543210");
        assertThat(PhoneNumbers.normalize("+91 98765-43210")).isEqualTo("9876543210");
        assertThat(PhoneNumbers.normalize("919876543210")).isEqualTo("9876543210");
        assertThat(PhoneNumbers.normalize("09876543210")).isEqualTo("9876543210");
        assertThat(PhoneNumbers.normalize("5876543210")).isNull();   // must start with 6, 7, 8 or 9
        assertThat(PhoneNumbers.normalize("98765")).isNull();
        assertThat(PhoneNumbers.normalize("abcdefghij")).isNull();
        assertThat(PhoneNumbers.normalize(null)).isNull();
    }

    @Test
    @DisplayName("passwords: each missing ingredient is named, a good one passes")
    void passwordPolicy() {
        assertThat(PasswordPolicy.violation("Sh0rt!")).contains("8 to 72");
        assertThat(PasswordPolicy.violation("NOLOWER1!")).contains("lowercase");
        assertThat(PasswordPolicy.violation("noupper1!")).contains("uppercase");
        assertThat(PasswordPolicy.violation("NoNumber!!")).contains("number");
        assertThat(PasswordPolicy.violation("NoSpecial12")).contains("special");
        assertThat(PasswordPolicy.violation("Has Space1!")).contains("spaces");
        assertThat(PasswordPolicy.violation("Zq7#kLm9$xP")).isNull();
        assertThat(PasswordPolicy.violation(null)).isNotNull();
    }

    @Test
    @DisplayName("passwords: common words (including the app's own name) are refused even with look-alike swaps")
    void commonPasswords() {
        assertThat(PasswordPolicy.isCommon("Password1!")).isTrue();
        assertThat(PasswordPolicy.isCommon("P@ssw0rd")).isTrue();
        assertThat(PasswordPolicy.isCommon("Venue#Hub2027")).isTrue();   // the app's own name is on the list
        assertThat(PasswordPolicy.isCommon("Zq7#kLm9$x")).isFalse();
    }

    @Test
    @DisplayName("addresses: must look like an address, not junk")
    void addresses() {
        assertThat(AddressRules.looksReal("12 MG Road")).isTrue();
        assertThat(AddressRules.looksReal("Lake View Apartments")).isTrue();
        assertThat(AddressRules.looksReal("aaaaaaaa")).isFalse();
        assertThat(AddressRules.looksReal("12345")).isFalse();
        assertThat(AddressRules.looksReal("Home")).isFalse();
        assertThat(AddressRules.looksReal(null)).isFalse();
    }
}
