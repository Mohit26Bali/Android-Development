package com.splitmate.splitmate.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// A household or friend group. Saved in the "expense_group" table.
@Entity
@Table(name = "expense_group")
public class ExpenseGroup {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    // Share this code so that others can join the group
    @Column(unique = true)
    private String joinCode;

    private Long createdBy;

    protected ExpenseGroup() {
    }

    public ExpenseGroup(String name, String joinCode, Long createdBy) {
        this.name = name;
        this.joinCode = joinCode;
        this.createdBy = createdBy;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getJoinCode() {
        return joinCode;
    }

    public void setJoinCode(String joinCode) {
        this.joinCode = joinCode;
    }
}
