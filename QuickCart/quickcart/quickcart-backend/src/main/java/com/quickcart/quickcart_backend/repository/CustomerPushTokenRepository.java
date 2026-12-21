
package com.quickcart.quickcart_backend.repository;

import com.quickcart.quickcart_backend.entity.CustomerPushToken;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CustomerPushTokenRepository
        extends JpaRepository<CustomerPushToken, Long> {

    // Find a device token, irrespective of its current owner.
    Optional<CustomerPushToken> findByExpoPushToken(String expoPushToken);

    // Retrieve all active device tokens belonging to a customer.
    List<CustomerPushToken> findAllByUser_IdAndActiveTrue(Long userId);

    // Retrieve all tokens belonging to a customer.
    List<CustomerPushToken> findAllByUser_Id(Long userId);
}
