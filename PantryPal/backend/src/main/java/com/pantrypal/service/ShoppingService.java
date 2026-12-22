package com.pantrypal.service;

import com.pantrypal.dto.*;
import com.pantrypal.entity.ShoppingItem;
import com.pantrypal.exception.NotFoundException;
import com.pantrypal.repository.ShoppingItemRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ShoppingService {
    private final ShoppingItemRepository repo;

    public ShoppingService(ShoppingItemRepository repo) { this.repo = repo; }

    @Transactional(readOnly = true)
    public List<ShoppingItemResponse> list() {
        return repo.findAllByOrderByPurchasedAscCreatedAtDesc().stream().map(ShoppingItemResponse::from).toList();
    }

    public ShoppingItemResponse create(ShoppingItemRequest r) {
        ShoppingItem s = new ShoppingItem();
        apply(s, r);
        return ShoppingItemResponse.from(repo.save(s));
    }

    public ShoppingItemResponse update(Long id, ShoppingItemRequest r) {
        ShoppingItem s = find(id);
        apply(s, r);
        return ShoppingItemResponse.from(s);
    }

    /** value=true marks purchased; value=false lets the user undo an accidental tick. */
    public ShoppingItemResponse setPurchased(Long id, boolean value) {
        ShoppingItem s = find(id);
        s.setPurchased(value);
        return ShoppingItemResponse.from(s);
    }

    public void delete(Long id) { repo.delete(find(id)); }

    private void apply(ShoppingItem s, ShoppingItemRequest r) {
        s.setName(r.name().trim());
        s.setQuantity(r.quantity());
        s.setUnit(r.unit().trim());
    }

    private ShoppingItem find(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Shopping item " + id + " not found"));
    }
}
