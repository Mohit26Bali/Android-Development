package com.pantrypal.service;

import com.pantrypal.dto.PantryItemResponse;
import com.pantrypal.dto.RecipeSuggestion;
import com.pantrypal.dto.RecipeSuggestion.Ingredient;
import com.pantrypal.exception.NotFoundException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * "What can we cook?" engine. Recipes are a built-in catalogue (no table needed for the MVP);
 * each ingredient is matched against the live pantry by a lowercase keyword.
 *
 * Business rules:
 *  1. Expired items are NEVER counted as available (food safety).
 *  2. Recipes that rescue soon-to-expire food rank higher (the app's whole purpose is reducing waste).
 *  3. Ranking: fully cookable first, then most expiring items used, then fewest missing, then quickest.
 */
@Service
@Transactional(readOnly = true)
public class RecipeService {

    /** display name, match keyword */
    private record Ing(String name, String key) {}

    private record Recipe(String slug, String title, String blurb, int minutes, int servings, List<Ing> ings, List<String> steps) {}

    private static Ing i(String name, String key) { return new Ing(name, key); }

    private static final List<Recipe> CATALOG = List.of(
            new Recipe("veggie-omelette", "Spinach Omelette", "Fluffy eggs folded around wilted spinach.", 10, 2,
                    List.of(i("Eggs", "egg"), i("Spinach", "spinach"), i("Milk", "milk"), i("Salt", "salt")),
                    List.of("Whisk 3 eggs with a splash of milk and a pinch of salt.", "Wilt the spinach in a hot pan for one minute.", "Pour in the eggs and cook on medium heat until the edges set.", "Fold in half and serve hot.")),
            new Recipe("french-toast", "Golden French Toast", "Turn stale bread into a sweet breakfast.", 15, 2,
                    List.of(i("Bread", "bread"), i("Eggs", "egg"), i("Milk", "milk"), i("Butter", "butter")),
                    List.of("Beat 2 eggs with half a cup of milk.", "Dip each slice of bread until soaked through.", "Melt butter in a pan and fry each side until golden.", "Serve warm with fruit or honey.")),
            new Recipe("egg-fried-rice", "Egg Fried Rice", "Weeknight comfort in a single pan.", 20, 3,
                    List.of(i("Rice", "rice"), i("Eggs", "egg"), i("Spinach", "spinach"), i("Olive oil", "olive oil"), i("Salt", "salt")),
                    List.of("Cook the rice and let it cool slightly.", "Scramble the eggs in oil and set aside.", "Stir-fry the spinach, then add the rice and eggs.", "Season with salt and toss on high heat for two minutes.")),
            new Recipe("banana-yogurt-bowl", "Banana Yogurt Bowl", "No cooking, ready in two minutes.", 5, 1,
                    List.of(i("Yogurt", "yogurt"), i("Bananas", "banana")),
                    List.of("Spoon the yogurt into a bowl.", "Slice the banana over the top.", "Add honey or nuts if you have them.")),
            new Recipe("spinach-yogurt-dip", "Creamy Spinach Dip", "A cool dip for bread or veggies.", 10, 4,
                    List.of(i("Spinach", "spinach"), i("Yogurt", "yogurt"), i("Salt", "salt")),
                    List.of("Blanch the spinach for 30 seconds, then squeeze out the water.", "Chop it finely.", "Stir into the yogurt with a pinch of salt.", "Chill for 10 minutes before serving.")),
            new Recipe("lemon-olive-rice", "Olive Oil Rice", "Simple, fragrant side dish.", 20, 3,
                    List.of(i("Rice", "rice"), i("Olive oil", "olive oil"), i("Salt", "salt")),
                    List.of("Rinse the rice until the water runs clear.", "Toast it in olive oil for a minute.", "Add water (1:2), salt, cover and simmer for 12 minutes.", "Rest for 5 minutes, then fluff with a fork.")),
            new Recipe("cheesy-toast", "Cheesy Butter Toast", "Crispy, melty, done fast.", 8, 1,
                    List.of(i("Bread", "bread"), i("Cheese", "cheese"), i("Butter", "butter")),
                    List.of("Butter both sides of the bread.", "Add cheese and fold or top with a second slice.", "Toast in a pan until golden and melted.")),
            new Recipe("pancakes", "Fluffy Pancakes", "Weekend breakfast classic.", 25, 3,
                    List.of(i("Flour", "flour"), i("Eggs", "egg"), i("Milk", "milk"), i("Butter", "butter")),
                    List.of("Whisk flour, egg and milk into a smooth batter.", "Melt butter in a pan over medium heat.", "Pour small rounds and cook until bubbles form.", "Flip and cook another minute.")),
            new Recipe("milk-rice-pudding", "Creamy Rice Pudding", "Uses up leftover milk and rice.", 35, 3,
                    List.of(i("Rice", "rice"), i("Milk", "milk"), i("Butter", "butter")),
                    List.of("Simmer the rice in milk, stirring often.", "Add a knob of butter once it thickens.", "Sweeten to taste and serve warm or chilled.")),
            new Recipe("spinach-egg-scramble", "Spinach Egg Scramble", "Protein-packed in five minutes.", 7, 2,
                    List.of(i("Eggs", "egg"), i("Spinach", "spinach"), i("Butter", "butter"), i("Salt", "salt")),
                    List.of("Melt butter in a pan and add the spinach.", "Pour in beaten eggs and stir gently.", "Season with salt and take off the heat while still soft.")));

    private final PantryService pantry;

    public RecipeService(PantryService pantry) { this.pantry = pantry; }

    public List<RecipeSuggestion> suggestions() {
        List<PantryItemResponse> items = pantry.list();
        return CATALOG.stream().map(r -> evaluate(r, items))
                .sorted(Comparator.comparing(RecipeSuggestion::canCook).reversed()
                        .thenComparing(Comparator.comparingInt(RecipeSuggestion::usesExpiring).reversed())
                        .thenComparingInt(RecipeSuggestion::missingCount)
                        .thenComparingInt(RecipeSuggestion::minutes))
                .toList();
    }

    public RecipeSuggestion get(String slug) {
        return suggestions().stream().filter(r -> r.slug().equals(slug))
                .findFirst().orElseThrow(() -> new NotFoundException("Recipe '" + slug + "' not found"));
    }

    private RecipeSuggestion evaluate(Recipe r, List<PantryItemResponse> items) {
        List<Ingredient> out = new ArrayList<>();
        int missing = 0, expiring = 0;
        for (Ing ing : r.ings()) {
            List<PantryItemResponse> matches = items.stream().filter(p -> p.name().toLowerCase().contains(ing.key())).toList();
            // Rule 1: only non-expired matches count. Prefer the one expiring soonest so it is used first.
            PantryItemResponse usable = matches.stream().filter(p -> !"EXPIRED".equals(p.expiryStatus()))
                    .min(Comparator.comparing(p -> p.daysUntilExpiry() == null ? Long.MAX_VALUE : p.daysUntilExpiry())).orElse(null);
            if (usable != null) {
                boolean soon = "EXPIRING_SOON".equals(usable.expiryStatus());
                if (soon) expiring++;
                out.add(new Ingredient(ing.name(), true, soon, false, usable.id()));
            } else {
                missing++;
                out.add(new Ingredient(ing.name(), false, false, !matches.isEmpty(), null));
            }
        }
        return new RecipeSuggestion(r.slug(), r.title(), r.blurb(), r.minutes(), r.servings(), out, r.steps(), missing, expiring, missing == 0);
    }
}
