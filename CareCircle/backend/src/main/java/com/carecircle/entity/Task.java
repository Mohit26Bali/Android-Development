package com.carecircle.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "task")
public class Task {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String title;
    @Column(length = 500) private String description;
    @Column(nullable = false) private String category;
    @ManyToOne(optional = false, fetch = FetchType.LAZY) @JoinColumn(name = "assignee_id")
    private HouseholdMember assignee;
    @ManyToOne(optional = false, fetch = FetchType.LAZY) @JoinColumn(name = "created_by_id")
    private HouseholdMember createdBy;
    @Column(nullable = false) private LocalDate dueDate;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Priority priority = Priority.MEDIUM;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Status status = Status.OPEN; // always starts OPEN
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Recurrence recurrence = Recurrence.NONE;
    /** For repeating tasks: hand the next occurrence to the NEXT member in the household (a chore wheel). */
    @Column(nullable = false) private boolean rotate;
    /** Points awarded when completed (0 while open). */
    @Column(nullable = false) private int points;
    @Column(nullable = false) private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime completedAt;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "completed_by_id")
    private HouseholdMember completedBy;
    /** The follow-up occurrence created when this repeating task was completed (blocks reopening). */
    private Long nextTaskId;
    /** Optimistic lock: two people completing the same task at once gives the slower one a 409. */
    @Version private long version;

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public HouseholdMember getAssignee() { return assignee; }
    public void setAssignee(HouseholdMember assignee) { this.assignee = assignee; }
    public HouseholdMember getCreatedBy() { return createdBy; }
    public void setCreatedBy(HouseholdMember createdBy) { this.createdBy = createdBy; }
    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }
    public Priority getPriority() { return priority; }
    public void setPriority(Priority priority) { this.priority = priority; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public Recurrence getRecurrence() { return recurrence; }
    public void setRecurrence(Recurrence recurrence) { this.recurrence = recurrence; }
    public boolean isRotate() { return rotate; }
    public void setRotate(boolean rotate) { this.rotate = rotate; }
    public int getPoints() { return points; }
    public void setPoints(int points) { this.points = points; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getCompletedAt() { return completedAt; }
    public void setCompletedAt(LocalDateTime completedAt) { this.completedAt = completedAt; }
    public HouseholdMember getCompletedBy() { return completedBy; }
    public void setCompletedBy(HouseholdMember completedBy) { this.completedBy = completedBy; }
    public Long getNextTaskId() { return nextTaskId; }
    public void setNextTaskId(Long nextTaskId) { this.nextTaskId = nextTaskId; }
}
