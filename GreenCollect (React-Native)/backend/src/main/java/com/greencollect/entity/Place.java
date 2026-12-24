package com.greencollect.entity;

import jakarta.persistence.Embeddable;

/** A point on the map. */
@Embeddable
public record Place(double latitude, double longitude) {

    /** In a straight line. */
    public double metresTo(Place other) {
        double lat = Math.toRadians(other.latitude - latitude);
        double lng = Math.toRadians(other.longitude - longitude);
        double h = Math.pow(Math.sin(lat / 2), 2)
                + Math.cos(Math.toRadians(latitude)) * Math.cos(Math.toRadians(other.latitude)) * Math.pow(Math.sin(lng / 2), 2);
        return 12_742_000 * Math.asin(Math.sqrt(h));
    }
}
