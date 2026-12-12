package com.quickcart.quickcart_backend.repository;

import com.quickcart.quickcart_backend.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByUserIdOrderByOrderDateDesc(Long userId);

    List<Order> findAllByOrderByOrderDateDesc();

    Optional<Order> findByIdAndUserId(Long orderId, Long userId);

}
