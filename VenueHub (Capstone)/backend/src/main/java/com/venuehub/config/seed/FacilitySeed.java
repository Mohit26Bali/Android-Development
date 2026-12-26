package com.venuehub.config.seed;

import java.time.LocalTime;

import org.springframework.stereotype.Component;

import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilityType;
import com.venuehub.repository.FacilityRepository;

/** Three demo facilities, made only when there are none. */
@Component
class FacilitySeed {

    private final FacilityRepository facilities;

    FacilitySeed(FacilityRepository facilities) {
        this.facilities = facilities;
    }

    void run() {
        if (facilities.count() > 0) return;
        facilities.save(new Facility("Badminton Court 1", FacilityType.COURT, "Indoor wooden court with good lighting.",
                "Sports Complex, Ground Floor", 4,
                "Non-marking shoes only. Bring your own racket. Leave the court on time for the next group.",
                LocalTime.of(6, 0), LocalTime.of(22, 0)));
        facilities.save(new Facility("Meeting Room A", FacilityType.ROOM, "Quiet room with a screen, whiteboard and video calling.",
                "Admin Block, First Floor", 8,
                "No food inside. Switch off the screen and lights when you leave.",
                LocalTime.of(9, 0), LocalTime.of(18, 0)));
        facilities.save(new Facility("Community Hall", FacilityType.HALL, "Large hall for events, classes and gatherings.",
                "Clubhouse, Ground Floor", 60,
                "Tables and chairs must be put back. No loud music after 9 pm.",
                LocalTime.of(8, 0), LocalTime.of(21, 0)));
    }
}
