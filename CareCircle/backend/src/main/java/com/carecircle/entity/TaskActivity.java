package com.carecircle.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** Append-only log of what happened to a task: CREATED, REASSIGNED, COMPLETED, REOPENED, RECURRED. */
@Entity
@Table(name = "task_activity")
public class TaskActivity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional = false, fetch = FetchType.LAZY) @JoinColumn(name = "task_id")
    private Task task;
    @Column(nullable = false) private String action;
    @Column(length = 300) private String note;
    @Column(nullable = false) private String actorName;
    @Column(nullable = false) private LocalDateTime createdAt;

    public TaskActivity() {}
    public TaskActivity(Task task, String action, String note, String actorName, LocalDateTime at) {
        this.task = task; this.action = action; this.note = note; this.actorName = actorName; this.createdAt = at;
    }
    public Long getId() { return id; }
    public Task getTask() { return task; }
    public String getAction() { return action; }
    public String getNote() { return note; }
    public String getActorName() { return actorName; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
