package com.greencollect.entity;

import java.math.BigDecimal;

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

@Entity
@Table(name = "collection_request_items", uniqueConstraints = @UniqueConstraint(columnNames = {"request_id", "category_id"}))
public class CollectionRequestItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", nullable = false)
    private CollectionRequest request;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private WasteCategory category;

    // The resident's estimate for this material, in the unit of the request
    @Column(precision = 8, scale = 2)
    private BigDecimal quantity;

    @Column(length = 200)
    private String notes;

    // The resident did not mention it; the collector took it along
    @Column(nullable = false)
    private boolean addedByCollector;

    // Null until weighed. Always kilos.
    @Column(precision = 8, scale = 2)
    private BigDecimal weighedKg;

    protected CollectionRequestItem() {
    }

    CollectionRequestItem(CollectionRequest request, WasteCategory category, BigDecimal quantity, String notes) {
        this.request = request;
        this.category = category;
        this.quantity = quantity;
        this.notes = notes;
    }

    void markAdded() {
        this.addedByCollector = true;
    }

    void weigh(BigDecimal kg) {
        this.weighedKg = kg;
    }

    public Long getId() { return id; }
    public WasteCategory getCategory() { return category; }
    public BigDecimal getQuantity() { return quantity; }
    public String getNotes() { return notes; }
    public boolean isAddedByCollector() { return addedByCollector; }
    public BigDecimal getWeighedKg() { return weighedKg; }
}
