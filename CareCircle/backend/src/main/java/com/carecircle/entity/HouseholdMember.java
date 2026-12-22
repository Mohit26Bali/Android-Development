package com.carecircle.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * A person in the household. `adult` is the permission switch: adults can assign tasks to anyone, reassign and delete;
 * children can only create tasks for themselves. `roleLabel` is just a friendly label ("Mum", "Teen"). Logs in with a
 * 4-digit PIN (BCrypt-hashed, never stored in plain text).
 */
@Entity
@Table(name = "household_member")
public class HouseholdMember {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String name;
    @Column(nullable = false) private String roleLabel;
    @Column(nullable = false) private boolean adult;
    @Column(nullable = false) private String avatarEmoji;
    /** Avatar background colour as "#RRGGBB". */
    @Column(nullable = false, length = 7) private String color;
    @Column(nullable = false) private String pinHash;
    @Column(nullable = false, updatable = false) private LocalDateTime createdAt = LocalDateTime.now();

    public HouseholdMember() {}
    public HouseholdMember(String name, String roleLabel, boolean adult, String avatarEmoji, String color, String pinHash) {
        this.name = name; this.roleLabel = roleLabel; this.adult = adult; this.avatarEmoji = avatarEmoji; this.color = color; this.pinHash = pinHash;
    }
    public Long getId() { return id; }
    public String getName() { return name; }
    public String getRoleLabel() { return roleLabel; }
    public boolean isAdult() { return adult; }
    public String getAvatarEmoji() { return avatarEmoji; }
    public String getColor() { return color; }
    public String getPinHash() { return pinHash; }
}
