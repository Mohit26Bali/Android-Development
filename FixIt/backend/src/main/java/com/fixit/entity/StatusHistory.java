package com.fixit.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** One row per status change (including the creation row, whose oldStatus is null). Append-only audit trail. */
@Entity
@Table(name = "status_history")
public class StatusHistory {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional = false, fetch = FetchType.LAZY) @JoinColumn(name = "request_id")
    private MaintenanceRequest request;
    @Enumerated(EnumType.STRING) private Status oldStatus;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Status newStatus;
    @Column(length = 500) private String note;
    @Column(nullable = false) private LocalDateTime changedAt;
    @Column(nullable = false) private String changedByName;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Role changedByRole;

    public StatusHistory() {}
    public StatusHistory(MaintenanceRequest request, Status oldStatus, Status newStatus, String note, LocalDateTime changedAt, String byName, Role byRole) {
        this.request = request; this.oldStatus = oldStatus; this.newStatus = newStatus; this.note = note;
        this.changedAt = changedAt; this.changedByName = byName; this.changedByRole = byRole;
    }
    public Long getId() { return id; }
    public MaintenanceRequest getRequest() { return request; }
    public Status getOldStatus() { return oldStatus; }
    public Status getNewStatus() { return newStatus; }
    public String getNote() { return note; }
    public LocalDateTime getChangedAt() { return changedAt; }
    public String getChangedByName() { return changedByName; }
    public Role getChangedByRole() { return changedByRole; }
}
