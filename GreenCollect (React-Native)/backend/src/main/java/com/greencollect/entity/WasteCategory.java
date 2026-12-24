package com.greencollect.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A material we accept. The colour is the colour of its layer in the bale. */
@Entity
@Table(name = "waste_categories")
public class WasteCategory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Stable name for the app's icons, e.g. "EWASTE"
    @Column(nullable = false, unique = true, length = 20)
    private String code;

    @Column(nullable = false, length = 40)
    private String name;

    @Column(nullable = false, length = 200)
    private String description;

    @Column(nullable = false, length = 200)
    private String examples;

    @Column(nullable = false, length = 300)
    private String handling;

    @Column(nullable = false, length = 7)
    private String color;

    @Column(nullable = false)
    private boolean active;

    protected WasteCategory() {
    }

    public WasteCategory(String code, String name, String description, String examples, String handling,
                         String color, boolean active) {
        this.code = code;
        this.name = name;
        this.description = description;
        this.examples = examples;
        this.handling = handling;
        this.color = color;
        this.active = active;
    }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public String getExamples() { return examples; }
    public String getHandling() { return handling; }
    public String getColor() { return color; }
    public boolean isActive() { return active; }
}
