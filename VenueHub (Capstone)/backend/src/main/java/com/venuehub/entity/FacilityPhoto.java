package com.venuehub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Which picture file belongs to a facility. The picture itself is a file in the photo folder
 * (see FacilityPhotoService), so this table stays small: one short row per photo.
 */
@Entity
@Table(name = "facility_photos")
public class FacilityPhoto {

    // Same value as the facility's id
    @Id
    private Long facilityId;

    @Column(nullable = false, length = 50)
    private String contentType;

    // Name of the file inside the photo folder, e.g. "3.jpg"
    @Column(nullable = false, length = 100)
    private String fileName;

    protected FacilityPhoto() {
    }

    public FacilityPhoto(Long facilityId, String contentType, String fileName) {
        this.facilityId = facilityId;
        this.contentType = contentType;
        this.fileName = fileName;
    }

    public Long getFacilityId() { return facilityId; }
    public String getContentType() { return contentType; }
    public String getFileName() { return fileName; }

    public void replace(String contentType, String fileName) {
        this.contentType = contentType;
        this.fileName = fileName;
    }
}
