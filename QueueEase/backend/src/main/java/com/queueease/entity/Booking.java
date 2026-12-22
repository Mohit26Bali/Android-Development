package com.queueease.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * An appointment. DOUBLE-BOOKING PROTECTION has two layers:
 *  1. BookingService locks the slot row (pessimistic write) and checks it is still AVAILABLE.
 *  2. activeSlotId holds the slot id ONLY while the booking is BOOKED (null once cancelled) and is UNIQUE,
 *     so even a bug or a race cannot store two active bookings for one slot. MySQL allows many NULLs in a unique column,
 *     which is exactly what lets a cancelled slot be re-booked later.
 */
@Entity
@Table(name = "booking")
public class Booking {
    public enum Status { BOOKED, CANCELLED }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true, length = 12) private String reference;
    @ManyToOne(optional = false, fetch = FetchType.LAZY) @JoinColumn(name = "provider_id")
    private ServiceProvider provider;
    @ManyToOne(optional = false, fetch = FetchType.LAZY) @JoinColumn(name = "slot_id")
    private ServiceSlot slot;
    @Column(unique = true) private Long activeSlotId;
    @ManyToOne(optional = false, fetch = FetchType.LAZY) @JoinColumn(name = "user_id")
    private AppUser user;
    @Column(nullable = false) private String customerName;
    @Column(nullable = false, length = 10) private String mobile;
    @Column(length = 300) private String note;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Status status = Status.BOOKED;
    @Column(nullable = false, updatable = false) private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime cancelledAt;

    public Booking() {}
    public Long getId() { return id; }
    public String getReference() { return reference; }
    public void setReference(String reference) { this.reference = reference; }
    public ServiceProvider getProvider() { return provider; }
    public void setProvider(ServiceProvider provider) { this.provider = provider; }
    public ServiceSlot getSlot() { return slot; }
    public void setSlot(ServiceSlot slot) { this.slot = slot; }
    public Long getActiveSlotId() { return activeSlotId; }
    public void setActiveSlotId(Long activeSlotId) { this.activeSlotId = activeSlotId; }
    public AppUser getUser() { return user; }
    public void setUser(AppUser user) { this.user = user; }
    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }
    public String getMobile() { return mobile; }
    public void setMobile(String mobile) { this.mobile = mobile; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getCancelledAt() { return cancelledAt; }
    public void setCancelledAt(LocalDateTime cancelledAt) { this.cancelledAt = cancelledAt; }
}
