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
@Table(name = "registrations", indexes = @Index(columnList = "event_id, status"))
public class Registration {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String registrationReference;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id")
    private Event event;

    // Null only for the invented people of the sample data
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private AppUser user;

    @Column(nullable = false, length = 60)
    private String participantName;

    @Column(nullable = false, length = 120)
    private String contact;

    // The contact in one fixed form, so "+91 98200 11111" and "9820011111" are the same person
    @Column(nullable = false, length = 120)
    private String contactKey;

    @Column(length = 300)
    private String note;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private RegistrationStatus status;

    // What the person agreed to. If the event differs later, the app says so
    @Column(nullable = false)
    private Instant agreedStart;

    @Column(nullable = false, length = 120)
    private String agreedVenue;

    @Column(unique = true, length = 64)
    private String clientKey;

    @Column(nullable = false, updatable = false)
    private Instant registeredAt;

    private Instant cancelledAt;

    protected Registration() {
    }

    public Registration(String reference, Event event, AppUser user, String participantName, String contact, String contactKey,
                        String note, RegistrationStatus status, String clientKey, Instant registeredAt) {
        this.registrationReference = reference;
        this.event = event;
        this.user = user;
        this.participantName = participantName;
        this.contact = contact;
        this.contactKey = contactKey;
        this.note = note;
        this.status = status;
        this.agreedStart = event.getStartTime();
        this.agreedVenue = event.getVenue();
        this.clientKey = clientKey;
        this.registeredAt = registeredAt;
    }

    public void giveSeat() {
        this.status = RegistrationStatus.ACTIVE;
    }

    public void cancel(Instant now) {
        this.status = RegistrationStatus.CANCELLED;
        this.cancelledAt = now;
    }

    public boolean eventMoved() {
        return !agreedStart.equals(event.getStartTime()) || !agreedVenue.equals(event.getVenue());
    }

    public Long getId() { return id; }
    public String getRegistrationReference() { return registrationReference; }
    public Event getEvent() { return event; }
    public AppUser getUser() { return user; }
    public String getParticipantName() { return participantName; }
    public String getContact() { return contact; }
    public String getContactKey() { return contactKey; }
    public String getNote() { return note; }
    public RegistrationStatus getStatus() { return status; }
    public Instant getRegisteredAt() { return registeredAt; }
    public Instant getCancelledAt() { return cancelledAt; }
}
