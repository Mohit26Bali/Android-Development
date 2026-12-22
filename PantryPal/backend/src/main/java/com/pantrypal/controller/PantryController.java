package com.pantrypal.controller;

import com.pantrypal.dto.*;
import com.pantrypal.service.PantryService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@Validated // enables the @Min/@Max checks on request parameters below
@RestController
@RequestMapping("/api/pantry")
public class PantryController {
    private final PantryService service;

    public PantryController(PantryService service) { this.service = service; }

    @GetMapping public List<PantryItemResponse> list() { return service.list(); }

    // NOTE: literal paths (/expiring, /summary, /stats) are matched before /{id}.
    @GetMapping("/expiring")
    public List<PantryItemResponse> expiring(
            @RequestParam(defaultValue = "7") @Min(value = 0, message = "days cannot be negative") @Max(value = 365, message = "days cannot exceed 365") int days) {
        return service.expiring(days);
    }

    @GetMapping("/summary") public DashboardSummary summary() { return service.summary(); }

    @GetMapping("/stats") public PantryStats stats() { return service.stats(); }

    @GetMapping("/{id}") public PantryItemResponse get(@PathVariable Long id) { return service.get(id); }

    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public PantryItemResponse create(@Valid @RequestBody PantryItemRequest r) { return service.create(r); }

    @PutMapping("/{id}")
    public PantryItemResponse update(@PathVariable Long id, @Valid @RequestBody PantryItemRequest r) { return service.update(id, r); }

    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) { service.delete(id); }
}
