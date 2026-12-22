package com.fixit.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * A person who can log in. `roles` lists every role the account may act as (stored as "RESIDENT,TECHNICIAN").
 * Normal sign-ups are RESIDENT only. The demo accounts hold both, which is how the brief's "demo role toggle" is
 * implemented SAFELY: switching asks the server for a new token, and the server checks the account really has that role.
 */
@Entity
@Table(name = "app_user")
public class AppUser {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String name;
    @Column(nullable = false, unique = true) private String email;
    /** Flat / unit number for residents (e.g. "B-402"); a desk name for technicians. */
    @Column(nullable = false) private String flat;
    @Column(nullable = false) private String roles;
    @Column(nullable = false) private String passwordHash;
    @Column(nullable = false, updatable = false) private LocalDateTime createdAt = LocalDateTime.now();

    public AppUser() {}
    public AppUser(String name, String email, String flat, Set<Role> roles, String passwordHash) {
        this.name = name; this.email = email; this.flat = flat; this.passwordHash = passwordHash;
        this.roles = roles.stream().sorted().map(Enum::name).collect(Collectors.joining(",")); // stable order
    }

    public Set<Role> roleSet() {
        return Arrays.stream(roles.split(",")).map(Role::valueOf).collect(Collectors.toCollection(LinkedHashSet::new));
    }
    public boolean hasRole(Role r) { return roleSet().contains(r); }
    /** The role a fresh login starts in: technician-only accounts start as TECHNICIAN, everyone else as RESIDENT. */
    public Role defaultRole() { return hasRole(Role.RESIDENT) ? Role.RESIDENT : Role.TECHNICIAN; }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getFlat() { return flat; }
    public String getPasswordHash() { return passwordHash; }
}
