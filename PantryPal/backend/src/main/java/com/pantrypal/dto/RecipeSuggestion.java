package com.pantrypal.dto;

import java.util.List;

/**
 * One recipe ranked against the CURRENT pantry.
 * canCook = every ingredient is available. usesExpiring = how many of the available ingredients are
 * close to expiry (so cooking this rescues food). missingCount includes ingredients that are only
 * present as already-expired items, because expired food is never offered as usable.
 */
public record RecipeSuggestion(
        String slug, String title, String blurb, int minutes, int servings,
        List<Ingredient> ingredients, List<String> steps,
        int missingCount, int usesExpiring, boolean canCook) {

    /** available: usable pantry item found. expiring: that item expires within 7 days. expired: only an expired match exists. */
    public record Ingredient(String name, boolean available, boolean expiring, boolean expired, Long pantryItemId) {
    }
}
