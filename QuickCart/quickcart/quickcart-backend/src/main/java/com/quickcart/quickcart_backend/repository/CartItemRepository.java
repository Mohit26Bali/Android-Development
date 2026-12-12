package com.quickcart.quickcart_backend.repository;

import com.quickcart.quickcart_backend.entity.CartItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    Optional<CartItem> findByIdAndCartId(Long itemId, Long cartId);
}
