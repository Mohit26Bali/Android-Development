package com.pantrypal.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** A person who can log in. Everyone shares the one demo household's pantry. Only a BCrypt hash is stored. */
@Entity
@Table(name = "app_user")
public class AppUser {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    /** Stored lower-case; unique so two accounts cannot share an email. */
    @Column(nullable = false, unique = true)
    private String email;

    /** BCrypt hash, never the plain password. */
    @Column(nullable = false)
    private String passwordHash;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public AppUser() {}

    public AppUser(String name, String email, String passwordHash) {
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
}
