package com.quickcart.quickcart_backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.quickcart.quickcart_backend.entity.Address;

public interface AddressRepository extends JpaRepository<Address, Long> {

    // A customer's addresses: the default first, then the newest
    List<Address> findByUserIdOrderByDefaultAddressDescIdDesc(Long userId);

    // Finds an address only if it belongs to this customer. This is the security
    // check: changing the id in a request can never reach someone else's address
    Optional<Address> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);

    Optional<Address> findByUserIdAndDefaultAddressTrue(Long userId);
}
