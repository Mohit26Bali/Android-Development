package com.venuehub.dto.response;

import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilityType;

/** photoUrl is null when there is no photo; the app then shows the illustration for the type. */
public record FacilityResponse(Long id, String name, FacilityType type, String description, String location,
                               int capacity, int maxHours, long pricePerHourPaise, String rules, String openingTime,
                               String closingTime, String photoUrl, boolean active) {

    public static FacilityResponse from(Facility f) {
        String photo = f.isHasPhoto() ? "/api/v1/facilities/" + f.getId() + "/photo" : null;
        return new FacilityResponse(f.getId(), f.getName(), f.getType(), f.getDescription(), f.getLocation(),
                f.getCapacity(), f.getMaxHours(), f.getPricePerHourPaise(), f.getRules(), f.getOpeningTime().toString(),
                f.getClosingTime().toString(), photo, f.isActive());
    }
}
