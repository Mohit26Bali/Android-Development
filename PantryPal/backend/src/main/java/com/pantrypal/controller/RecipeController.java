package com.pantrypal.controller;

import com.pantrypal.dto.RecipeSuggestion;
import com.pantrypal.service.RecipeService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/recipes")
public class RecipeController {
    private final RecipeService service;

    public RecipeController(RecipeService service) { this.service = service; }

    /** All recipes ranked for the current pantry (cookable + expiring-rescuing first). */
    @GetMapping("/suggestions") public List<RecipeSuggestion> suggestions() { return service.suggestions(); }

    @GetMapping("/{slug}") public RecipeSuggestion get(@PathVariable String slug) { return service.get(slug); }
}
