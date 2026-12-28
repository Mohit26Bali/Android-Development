package com.venuehub.config.seed;

import org.springframework.stereotype.Component;

import com.venuehub.entity.BookingPurpose;
import com.venuehub.entity.FacilityType;
import com.venuehub.repository.BookingPurposeRepository;

/**
 * The starting list of booking purposes, made only when there are none. Each has its own longest booking, and
 * the facility's own limit (court 2, room 4, hall 8) is still the ceiling. Administrators can add and change them.
 */
@Component
class PurposeSeed {

    private final BookingPurposeRepository purposes;

    PurposeSeed(BookingPurposeRepository purposes) {
        this.purposes = purposes;
    }

    void run() {
        if (purposes.count() > 0) return;
        add("Casual game", FacilityType.COURT, 1);
        add("Coaching or practice", FacilityType.COURT, 2);
        add("Tournament match", FacilityType.COURT, 2);
        add("Quick meeting", FacilityType.ROOM, 1);
        add("Team meeting", FacilityType.ROOM, 2);
        add("Interview", FacilityType.ROOM, 2);
        add("Workshop or training", FacilityType.ROOM, 4);
        add("Class", FacilityType.HALL, 2);
        add("Meeting or seminar", FacilityType.HALL, 3);
        add("Birthday or party", FacilityType.HALL, 6);
        add("Wedding or large event", FacilityType.HALL, 8);
    }

    private void add(String name, FacilityType type, int maxHours) {
        purposes.save(new BookingPurpose(name, type, maxHours));
    }
}
