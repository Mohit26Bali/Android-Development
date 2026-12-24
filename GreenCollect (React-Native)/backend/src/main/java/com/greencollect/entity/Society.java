package com.greencollect.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "societies")
public class Society {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String name;

    @Column(nullable = false, length = 160)
    private String address;

    @Column(nullable = false, length = 60)
    private String area;

    @Column(nullable = false)
    private int homes;

    @Embedded
    private Place place;

    protected Society() {
    }

    public Society(String name, String address, String area, int homes, Place place) {
        this.name = name;
        this.address = address;
        this.area = area;
        this.homes = homes;
        this.place = place;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getAddress() { return address; }
    public String getArea() { return area; }
    public int getHomes() { return homes; }
    public Place getPlace() { return place; }
}
