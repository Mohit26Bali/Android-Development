package com.foodrescue.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "organisations")
public class Organisation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    // e.g. Food bank, Shelter, Community kitchen
    @Column(nullable = false, length = 60)
    private String organisationType;

    @Column(nullable = false, length = 100)
    private String contactName;

    @Column(nullable = false, length = 20)
    private String phone;

    @Column(nullable = false)
    private boolean active = true;

    protected Organisation() {
    }

    public Organisation(String name, String organisationType, String contactName, String phone) {
        this.name = name;
        this.organisationType = organisationType;
        this.contactName = contactName;
        this.phone = phone;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getOrganisationType() { return organisationType; }
    public String getContactName() { return contactName; }
    public String getPhone() { return phone; }
    public boolean isActive() { return active; }
}
