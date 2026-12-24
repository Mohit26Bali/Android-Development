package com.foodrescue.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Which picture file belongs to a donation. The picture itself is a file in the photo folder
 * (see PhotoService), so this table stays small and readable: one short row per photo.
 */
@Entity
@Table(name = "donation_photo_files")
public class DonationPhoto {

    // Same value as the donation's id
    @Id
    private Long donationId;

    @Column(nullable = false, length = 50)
    private String contentType;

    // Name of the file inside the photo folder, e.g. "12.jpg"
    @Column(nullable = false, length = 100)
    private String fileName;

    protected DonationPhoto() {
    }

    public DonationPhoto(Long donationId, String contentType, String fileName) {
        this.donationId = donationId;
        this.contentType = contentType;
        this.fileName = fileName;
    }

    public Long getDonationId() { return donationId; }
    public String getContentType() { return contentType; }
    public String getFileName() { return fileName; }

    public void replace(String contentType, String fileName) {
        this.contentType = contentType;
        this.fileName = fileName;
    }
}
