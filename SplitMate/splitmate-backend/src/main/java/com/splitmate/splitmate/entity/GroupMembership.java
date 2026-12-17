package com.splitmate.splitmate.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

// "This person is in this group". It links Member and ExpenseGroup, so a person
// can be in many groups and a group has many people.
@Entity
@Table(name = "group_membership",
        uniqueConstraints = @UniqueConstraint(columnNames = {"groupId", "memberId"}))
public class GroupMembership {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long groupId;

    @Column(nullable = false)
    private Long memberId;

    protected GroupMembership() {
    }

    public GroupMembership(Long groupId, Long memberId) {
        this.groupId = groupId;
        this.memberId = memberId;
    }

    public Long getGroupId() {
        return groupId;
    }

    public Long getMemberId() {
        return memberId;
    }
}
