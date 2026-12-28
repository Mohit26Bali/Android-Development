package com.venuehub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * An EXTRA picture of a facility, shown in its gallery after the main photo. The picture is a file in the photo folder
 * (see GalleryService); this row only remembers whose it is and what file it is, like FacilityPhoto does for the main one.
 */
@Entity
@Table(name = "facility_gallery")
public class GalleryPhoto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long facilityId;

    @Column(nullable = false, length = 50)
    private String contentType;

    // e.g. "g12.jpg": the row id, so two uploads can never overwrite each other
    @Column(length = 100)
    private String fileName;

    protected GalleryPhoto() {
    }

    public GalleryPhoto(Long facilityId, String contentType) {
        this.facilityId = facilityId;
        this.contentType = contentType;
    }

    public void setFileName(String fileName) { this.fileName = fileName; }

    public Long getId() { return id; }
    public Long getFacilityId() { return facilityId; }
    public String getContentType() { return contentType; }
    public String getFileName() { return fileName; }
}
