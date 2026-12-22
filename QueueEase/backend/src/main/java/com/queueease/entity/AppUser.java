package com.queueease.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** A customer account. Logs in with mobile number + password; only a BCrypt hash is stored. */
@Entity
@Table(name = "app_user")
public class AppUser {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String name;
    /** 10-digit Indian mobile, unique: it is the login id. */
    @Column(nullable = false, unique = true, length = 10) private String mobile;
    @Column(nullable = false) private String passwordHash;
    @Column(nullable = false, updatable = false) private LocalDateTime createdAt = LocalDateTime.now();

    public AppUser() {}
    public AppUser(String name, String mobile, String passwordHash) {
        this.name = name; this.mobile = mobile; this.passwordHash = passwordHash;
    }
    public Long getId() { return id; }
    public String getName() { return name; }
    public String getMobile() { return mobile; }
    public String getPasswordHash() { return passwordHash; }
}
