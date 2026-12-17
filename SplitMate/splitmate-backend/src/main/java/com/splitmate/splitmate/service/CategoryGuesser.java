package com.splitmate.splitmate.service;

import com.splitmate.splitmate.entity.Category;

import java.util.List;
import java.util.Map;

// Guesses a category from the words in a description. It is used once, to give
// a category to expenses saved before categories existed. From then on, people
// choose the category themselves.
public final class CategoryGuesser {

    // checked in this order, so the first match wins
    private static final Map<Category, List<String>> WORDS = new java.util.LinkedHashMap<>();

    static {
        WORDS.put(Category.GROCERIES, List.of("grocer", "vegetable", "milk", "supermarket"));
        WORDS.put(Category.FOOD, List.of("dinner", "lunch", "breakfast", "food",
                "pizza", "snack", "meal", "restaurant", "cafe", "coffee"));
        WORDS.put(Category.TRAVEL, List.of("taxi", "cab", "fuel", "petrol", "bus",
                "train", "travel", "flight", "trip", "uber", "ola", "toll"));
        WORDS.put(Category.RENT, List.of("rent", "hotel", "room", "stay"));
        WORDS.put(Category.BILLS, List.of("electric", "water", "internet", "wifi",
                "bill", "gas", "recharge"));
        WORDS.put(Category.SHOPPING, List.of("shop", "clothes", "amazon", "gift"));
        WORDS.put(Category.ENTERTAINMENT, List.of("movie", "cinema", "party",
                "game", "concert", "netflix"));
    }

    private CategoryGuesser() {
    }

    public static Category guess(String description) {
        String text = description == null ? "" : description.toLowerCase();

        for (Map.Entry<Category, List<String>> entry : WORDS.entrySet()) {
            for (String word : entry.getValue()) {
                if (text.contains(word)) {
                    return entry.getKey();
                }
            }
        }
        return Category.OTHER;
    }
}
