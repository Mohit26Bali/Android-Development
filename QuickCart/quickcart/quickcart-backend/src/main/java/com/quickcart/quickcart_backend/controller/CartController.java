package com.quickcart.quickcart_backend.controller;

import com.quickcart.quickcart_backend.dto.AddToCartRequest;
import com.quickcart.quickcart_backend.dto.CartResponse;
import com.quickcart.quickcart_backend.dto.UpdateCartItemRequest;
import com.quickcart.quickcart_backend.service.CartService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public CartResponse getCart(Authentication authentication) {

        return cartService.getCart(authentication.getName());
    }

    @PostMapping("/items")
    @ResponseStatus(HttpStatus.OK)
    public CartResponse addItem(
            Authentication authentication,
            @Valid @RequestBody AddToCartRequest request) {

        return cartService.addItem(
                authentication.getName(),
                request.productId(),
                request.quantity()
        );
    }

    // PUT and PATCH do the same here: only the quantity changes
    @RequestMapping(path = "/items/{itemId}",
            method = {RequestMethod.PUT, RequestMethod.PATCH})
    public CartResponse updateItem(
            Authentication authentication,
            @PathVariable Long itemId,
            @Valid @RequestBody UpdateCartItemRequest request) {

        return cartService.updateItem(
                authentication.getName(),
                itemId,
                request.quantity()
        );
    }

    @DeleteMapping("/items/{itemId}")
    public CartResponse removeItem(
            Authentication authentication,
            @PathVariable Long itemId) {

        return cartService.removeItem(
                authentication.getName(), itemId);
    }

    @DeleteMapping
    public CartResponse clearCart(Authentication authentication) {

        return cartService.clearCart(authentication.getName());
    }
}
