package com.campusconnect.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "campus_locations")
public class CampusLocation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)
    private String name;

    @Column(nullable = false, length = 60)
    private String building;

    @Column(nullable = false)
    private boolean active = true;

    protected CampusLocation() {
    }

    public CampusLocation(String name, String building) {
        this.name = name;
        this.building = building;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getBuilding() { return building; }
    public boolean isActive() { return active; }
}
