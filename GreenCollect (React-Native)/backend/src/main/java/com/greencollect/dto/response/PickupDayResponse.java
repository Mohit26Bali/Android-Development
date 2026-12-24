package com.greencollect.dto.response;

import java.time.LocalDate;

import com.greencollect.entity.PickupDay;

public record PickupDayResponse(Long id, LocalDate date, Long societyId, String societyName, String collectorName,
                                int capacity, int placesLeft) {

    public static PickupDayResponse from(PickupDay d, int taken) {
        return new PickupDayResponse(d.getId(), d.getDate(), d.getSociety().getId(), d.getSociety().getName(),
                d.getCollector().getName(), d.getCapacity(), Math.max(0, d.getCapacity() - taken));
    }
}
