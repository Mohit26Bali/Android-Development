package com.avenir.entity;

import jakarta.persistence.*;

/**
 * A person who can log in. Stored in the "customers" table.
 * The role decides what they may do: CUSTOMER uses their own accounts,
 * ADMIN can view everything.
 */
@Entity
@Table(name = "customers")
public class Customer {

    public enum Role { CUSTOMER, ADMIN }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) // the database numbers it
    private Long customerId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true) // used to log in
    private String email;

    @Column(nullable = false)
    private String password; // BCrypt hash, never plain text

    @Enumerated(EnumType.STRING) // saved as text, not as a number
    @Column(nullable = false)
    private Role role;

    // Required by JPA when it loads a row from the database
    protected Customer() {}

    // Used by our code to create a new customer
    public Customer(String name, String email, String password, Role role) {
        this.name = name;
        this.email = email;
        this.password = password;
        this.role = role;
    }

    public Long getCustomerId() { return customerId; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getPassword() { return password; }
    public Role getRole() { return role; }
}
