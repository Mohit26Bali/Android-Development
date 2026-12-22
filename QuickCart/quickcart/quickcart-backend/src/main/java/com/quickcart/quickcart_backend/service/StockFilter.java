package com.quickcart.quickcart_backend.service;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;

// Which products a search should return, by stock
public enum StockFilter {

    ANY,            // every product, in stock or not
    IN_STOCK,       // stock quantity greater than zero
    OUT_OF_STOCK;   // stock quantity equal to zero

    // Accepts "in_stock", "in-stock", "IN STOCK" and so on. Empty means the
    // given default.
    public static StockFilter parse(String text, StockFilter ifEmpty) {
        if (text == null || text.isBlank()) return ifEmpty;
        try {
            return valueOf(text.trim().toUpperCase(Locale.ROOT)
                    .replace('-', '_').replace(' ', '_'));
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "availability must be any, in_stock or out_of_stock");
        }
    }
}
