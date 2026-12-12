package com.avenir.dto;

import com.avenir.entity.Customer;

/** A customer as the admin sees them. The password is never included. */
public record CustomerResponse(
        Long customerId,
        String name,
        String email
) {
    public static CustomerResponse from(Customer customer) {
        return new CustomerResponse(customer.getCustomerId(),
                customer.getName(), customer.getEmail());
    }
}
