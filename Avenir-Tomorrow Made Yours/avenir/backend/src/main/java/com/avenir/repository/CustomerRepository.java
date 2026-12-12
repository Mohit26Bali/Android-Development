package com.avenir.repository;

import com.avenir.entity.Customer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * Database access for customers. JpaRepository already gives save(),
 * findById(), findAll() and count(); Spring writes the code.
 */
public interface CustomerRepository extends JpaRepository<Customer, Long> {

    // For the admin: customers only, not admin accounts
    List<Customer> findByRole(Customer.Role role);

    // Used at login. Spring builds the query from the method name.
    Optional<Customer> findByEmail(String email);
}
