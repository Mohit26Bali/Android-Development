package com.campusconnect.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** In its own table, so a list of items never loads pictures. Deleted when the item is picked up. */
@Entity
@Table(name = "item_photos")
public class ItemPhoto {

    @Id
    private Long itemId;

    @Column(nullable = false, columnDefinition = "mediumblob")
    private byte[] jpeg;

    protected ItemPhoto() {
    }

    public ItemPhoto(Long itemId, byte[] jpeg) {
        this.itemId = itemId;
        this.jpeg = jpeg;
    }

    public byte[] getJpeg() { return jpeg; }
}
