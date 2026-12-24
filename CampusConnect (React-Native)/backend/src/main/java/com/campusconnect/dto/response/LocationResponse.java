package com.campusconnect.dto.response;

import com.campusconnect.entity.CampusLocation;

public record LocationResponse(Long id, String name, String building) {

    public static LocationResponse from(CampusLocation l) {
        return new LocationResponse(l.getId(), l.getName(), l.getBuilding());
    }
}
