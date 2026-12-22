package com.pantrypal.controller;

import com.pantrypal.dto.*;
import com.pantrypal.service.ShoppingService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/shopping-list")
public class ShoppingController {
    private final ShoppingService service;

    public ShoppingController(ShoppingService service) { this.service = service; }

    @GetMapping public List<ShoppingItemResponse> list() { return service.list(); }

    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public ShoppingItemResponse create(@Valid @RequestBody ShoppingItemRequest r) { return service.create(r); }

    @PutMapping("/{id}")
    public ShoppingItemResponse update(@PathVariable Long id, @Valid @RequestBody ShoppingItemRequest r) { return service.update(id, r); }

    @PatchMapping("/{id}/purchased")
    public ShoppingItemResponse purchased(@PathVariable Long id, @RequestParam(defaultValue = "true") boolean value) {
        return service.setPurchased(id, value);
    }

    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) { service.delete(id); }
}
