package com.quickcart.quickcart_backend.repository;

import com.quickcart.quickcart_backend.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductRepository extends JpaRepository<Product, Long> {
}
