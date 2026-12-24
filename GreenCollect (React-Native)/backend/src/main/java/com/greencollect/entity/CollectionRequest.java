package com.greencollect.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.CascadeType;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Index;

@Entity
@Table(name = "collection_requests", indexes = @Index(columnList = "status, scheduledDate"))
public class CollectionRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Random, so it works like a key: whoever has a guest's reference may see and cancel that booking
    @Column(nullable = false, unique = true, length = 20)
    private String reference;

    // Null for a guest
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "requester_id")
    private AppUser requester;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "society_id")
    private Society society;

    // Null until a collector takes it, or from the start when booked on a pickup day
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "collector_id")
    private AppUser collector;

    // Set while this request holds a place on that day
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pickup_day_id")
    private PickupDay pickupDay;

    @Column(nullable = false, length = 60)
    private String requesterName;

    @Column(nullable = false, length = 20)
    private String contact;

    @Column(nullable = false, length = 200)
    private String address;

    @Column(nullable = false, length = 60)
    private String area;

    // Null when nobody told us where the address is on the map
    @Embedded
    private Place place;

    @Column(length = 300)
    private String instructions;

    @Column(nullable = false)
    private LocalDate preferredDate;

    private LocalDate scheduledDate;

    @Column(nullable = false, precision = 8, scale = 2)
    private BigDecimal estimatedQuantity;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private QuantityUnit quantityUnit;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private CollectionStatus status;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private RepeatEvery repeatEvery;

    @Column(nullable = false)
    private int missedCount;

    // Random keys from the phone: sending the same thing twice stores it once
    @Column(unique = true, length = 64)
    private String clientKey;

    @Column(length = 64)
    private String weighKey;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    private Instant collectedAt;

    @OneToMany(mappedBy = "request", cascade = CascadeType.ALL)
    @OrderBy("id")
    private List<CollectionRequestItem> items = new ArrayList<>();

    protected CollectionRequest() {
    }

    public CollectionRequest(String reference, AppUser requester, Society society, String requesterName,
                             String contact, String address, String area, String instructions,
                             LocalDate preferredDate, BigDecimal estimatedQuantity, QuantityUnit quantityUnit,
                             RepeatEvery repeatEvery, String clientKey, Instant createdAt) {
        this.reference = reference;
        this.requester = requester;
        this.society = society;
        this.requesterName = requesterName;
        this.contact = contact;
        this.address = address;
        this.area = area;
        this.instructions = instructions;
        this.preferredDate = preferredDate;
        this.estimatedQuantity = estimatedQuantity;
        this.quantityUnit = quantityUnit;
        this.repeatEvery = repeatEvery;
        this.clientKey = clientKey;
        this.createdAt = createdAt;
        this.status = CollectionStatus.REQUESTED; // always, whatever the client sends
    }

    public void addItem(WasteCategory category, BigDecimal quantity, String notes) {
        items.add(new CollectionRequestItem(this, category, quantity, notes));
    }

    public void setPlace(Place place) {
        this.place = place;
    }

    /** Holds a place on a pickup day; that day's collector will come. */
    public void takePlace(PickupDay day) {
        this.pickupDay = day;
        this.collector = day.getCollector();
    }

    /** Null day = the collector comes on a date that is not a pickup day of the society. */
    public void schedule(LocalDate date, PickupDay day, AppUser by) {
        this.status = CollectionStatus.SCHEDULED;
        this.scheduledDate = date;
        this.pickupDay = day;
        this.collector = by;
    }

    public void missed(LocalDate newDate, PickupDay day) {
        this.missedCount++;
        this.scheduledDate = newDate;
        this.pickupDay = day;
    }

    /** Gives the place back, so somebody else can have it. */
    public void cancel() {
        this.status = CollectionStatus.CANCELLED;
        this.pickupDay = null;
    }

    public void collect(Instant now) {
        this.status = CollectionStatus.COLLECTED;
        this.collectedAt = now;
    }

    /** A material the resident did not mention is added. */
    public void weigh(WasteCategory category, BigDecimal kg) {
        items.stream().filter(i -> i.getCategory().getId().equals(category.getId())).findFirst().orElseGet(() -> {
            addItem(category, null, null);
            CollectionRequestItem added = items.get(items.size() - 1);
            added.markAdded();
            return added;
        }).weigh(kg);
    }

    public void setWeighKey(String weighKey) {
        this.weighKey = weighKey;
    }

    /** Null when nothing was weighed: an estimate is never passed off as a weight. */
    public BigDecimal totalKg() {
        return items.stream().map(CollectionRequestItem::getWeighedKg).filter(kg -> kg != null)
                .reduce(BigDecimal::add).orElse(null);
    }

    public Long getId() { return id; }
    public String getReference() { return reference; }
    public AppUser getRequester() { return requester; }
    public Society getSociety() { return society; }
    public AppUser getCollector() { return collector; }
    public PickupDay getPickupDay() { return pickupDay; }
    public String getRequesterName() { return requesterName; }
    public String getContact() { return contact; }
    public String getAddress() { return address; }
    public String getArea() { return area; }
    public Place getPlace() { return place; }
    public String getInstructions() { return instructions; }
    public LocalDate getPreferredDate() { return preferredDate; }
    public LocalDate getScheduledDate() { return scheduledDate; }
    public BigDecimal getEstimatedQuantity() { return estimatedQuantity; }
    public QuantityUnit getQuantityUnit() { return quantityUnit; }
    public CollectionStatus getStatus() { return status; }
    public RepeatEvery getRepeatEvery() { return repeatEvery; }
    public int getMissedCount() { return missedCount; }
    public String getWeighKey() { return weighKey; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getCollectedAt() { return collectedAt; }
    public List<CollectionRequestItem> getItems() { return items; }
}
