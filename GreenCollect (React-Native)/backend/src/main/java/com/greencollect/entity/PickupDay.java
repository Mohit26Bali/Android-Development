package com.greencollect.entity;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/** A day on which a collector visits a society, with room for a limited number of homes. */
@Entity
@Table(name = "pickup_days", uniqueConstraints = @UniqueConstraint(columnNames = {"society_id", "pickup_date"}))
public class PickupDay {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "society_id", nullable = false)
    private Society society;

    @Column(name = "pickup_date", nullable = false)
    private LocalDate date;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "collector_id", nullable = false)
    private AppUser collector;

    @Column(nullable = false)
    private int capacity;

    protected PickupDay() {
    }

    public PickupDay(Society society, LocalDate date, AppUser collector, int capacity) {
        this.society = society;
        this.date = date;
        this.collector = collector;
        this.capacity = capacity;
    }

    public Long getId() { return id; }
    public Society getSociety() { return society; }
    public LocalDate getDate() { return date; }
    public AppUser getCollector() { return collector; }
    public int getCapacity() { return capacity; }
}
