package com.campusconnect.service;

import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/** Small helpers for what people type. */
final class Text {

    // Words that say nothing about a thing
    private static final Set<String> EMPTY = Set.of("the", "and", "with", "has", "have", "for", "was", "were", "from", "near",
            "left", "lost", "found", "one", "two", "its", "it", "my", "our", "this", "that", "there", "some", "about", "very",
            "small", "big", "large", "old", "new", "please", "colour", "color", "coloured", "colored");

    private Text() {
    }

    static String orNull(String text) {
        return text == null || text.isBlank() ? null : text.trim();
    }

    /** The words that describe something, in the order they appear. */
    static Set<String> words(String... texts) {
        return Arrays.stream(texts).filter(Objects::nonNull)
                .flatMap(t -> Arrays.stream(t.toLowerCase(Locale.ROOT).split("[^\\p{L}\\p{N}]+")))
                .filter(w -> w.length() > 2 && !EMPTY.contains(w))
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    /** Does the listing already say this? Compares words, so capitals, commas and order do not hide it. */
    static boolean givesAway(String privateDetail, String... listing) {
        Set<String> secret = words(privateDetail);
        return !secret.isEmpty() && words(listing).containsAll(secret);
    }
}
