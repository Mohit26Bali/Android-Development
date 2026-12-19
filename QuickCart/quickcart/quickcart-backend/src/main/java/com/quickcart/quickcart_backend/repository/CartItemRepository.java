package com.quickcart.quickcart_backend.repository;

import com.quickcart.quickcart_backend.entity.CartItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    Optional<CartItem> findByIdAndCartId(Long itemId, Long cartId);

    // Used when a product is deleted: it must leave every customer's cart first,
    // because a cart line cannot point at a product that no longer exists
    @Modifying(clearAutomatically = true)
    @Query("delete from CartItem ci where ci.product.id = :productId")
    void deleteByProductId(@Param("productId") Long productId);
}
