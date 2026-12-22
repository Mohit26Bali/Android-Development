package com.pantrypal.repository;

import com.pantrypal.entity.ShoppingItem;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ShoppingItemRepository extends JpaRepository<ShoppingItem, Long> {
    /** Unpurchased first, then newest first. */
    List<ShoppingItem> findAllByOrderByPurchasedAscCreatedAtDesc();
    long countByPurchasedFalse();
}
