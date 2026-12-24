package com.eventhive.entity;

import java.time.Instant;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "events", indexes = @Index(columnList = "status, startTime"))
public class Event {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "organiser_id")
    private AppUser organiser;

    @Column(nullable = false, length = 100)
    private String title;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private EventCategory category;

    @Column(length = 2000)
    private String description;

    @Column(nullable = false, length = 120)
    private String venue;

    @Column(nullable = false)
    private Instant startTime;

    @Column(nullable = false)
    private Instant endTime;

    @Column(nullable = false)
    private int capacity;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private EventStatus status = EventStatus.OPEN;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    protected Event() {
    }

    public Event(AppUser organiser, Instant createdAt) {
        this.organiser = organiser;
        this.createdAt = createdAt;
    }

    public void describe(String title, EventCategory category, String description, String venue, Instant startTime,
                         Instant endTime, int capacity) {
        this.title = title;
        this.category = category;
        this.description = description;
        this.venue = venue;
        this.startTime = startTime;
        this.endTime = endTime;
        this.capacity = capacity;
    }

    public void callOff() {
        this.status = EventStatus.CANCELLED;
    }

    public Long getId() { return id; }
    public AppUser getOrganiser() { return organiser; }
    public String getTitle() { return title; }
    public EventCategory getCategory() { return category; }
    public String getDescription() { return description; }
    public String getVenue() { return venue; }
    public Instant getStartTime() { return startTime; }
    public Instant getEndTime() { return endTime; }
    public int getCapacity() { return capacity; }
    public EventStatus getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
}
