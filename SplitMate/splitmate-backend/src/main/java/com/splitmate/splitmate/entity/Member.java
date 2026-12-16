package com.splitmate.splitmate.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;


@Entity // stores objects of this class in the database
@Table(name = "group_member")
public class Member {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String email; // used to log in

    @Column(nullable = false)
    private Long groupId;

    // BCrypt hash, never the password itself. Empty means cannot log in.
    private String passwordHash;

    // JPA needs an empty constructor to build objects from database rows
    protected Member() {
    }

    public Member(String name, String email, Long groupId) {
        this.name = name;
        this.email = email;
        this.groupId = groupId;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public Long getGroupId() {
        return groupId;
    }
}
