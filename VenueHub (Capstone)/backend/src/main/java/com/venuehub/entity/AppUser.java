package com.venuehub.entity;

import java.util.HashSet;
import java.util.Set;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;

@Entity
@Table(name = "users")
public class AppUser {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, unique = true, length = 150)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;

    // Filled in during sign-up step 2. The phone is stored as 10 digits.
    @Column(length = 15)
    private String phone;

    @Column(length = 255)
    private String address;

    // What the member will use VenueHub for (sign-up step 3). Kept in the table user_interests.
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "user_interests", joinColumns = @JoinColumn(name = "user_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "interest", length = 30)
    private Set<UsageType> interests = new HashSet<>();

    // False until the sign-up steps are finished (step 3 may be skipped, but it must be answered)
    @Column(nullable = false)
    private boolean onboardingDone;

    @Column(nullable = false)
    private boolean active = true;

    protected AppUser() {
    }

    /** A new account from the sign-up form: only the basics, the rest comes in the next steps. */
    public AppUser(String name, String email, String passwordHash, Role role) {
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
    }

    /** A complete account (demo data). */
    public AppUser(String name, String email, String passwordHash, Role role, String phone, String address) {
        this(name, email, passwordHash, role);
        this.phone = phone;
        this.address = address;
        this.onboardingDone = true;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public Role getRole() { return role; }
    public String getPhone() { return phone; }
    public String getAddress() { return address; }
    public Set<UsageType> getInterests() { return interests; }
    public boolean isOnboardingDone() { return onboardingDone; }
    public boolean isActive() { return active; }

    public boolean hasContact() { return phone != null && address != null; }

    public void updateContact(String phone, String address) {
        this.phone = phone;
        this.address = address;
    }

    /** Saves the choices and finishes sign-up. An empty set means the person skipped the question. */
    public void finishOnboarding(Set<UsageType> chosen) {
        this.interests.clear();
        this.interests.addAll(chosen);
        this.onboardingDone = true;
    }

    public void rename(String newName) {
        this.name = newName;
    }

    public void changePassword(String newHash) {
        this.passwordHash = newHash;
    }
}
