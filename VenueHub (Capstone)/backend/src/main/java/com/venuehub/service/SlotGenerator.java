package com.venuehub.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

import org.springframework.stereotype.Component;

import com.venuehub.config.BookingProperties;
import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilitySlot;
import com.venuehub.repository.FacilitySlotRepository;

/** Makes a facility's slots for one day: one per slot length, inside opening hours. Safe to run twice. */
@Component
public class SlotGenerator {

    private final FacilitySlotRepository slots;
    private final BookingProperties rules;

    public SlotGenerator(FacilitySlotRepository slots, BookingProperties rules) {
        this.slots = slots;
        this.rules = rules;
    }

    /** Returns how many new slots were made. */
    public int generate(Facility facility, LocalDate date) {
        int made = 0;
        LocalTime time = facility.getOpeningTime();
        while (!time.plusMinutes(rules.slotMinutes()).isAfter(facility.getClosingTime())) {
            Instant start = date.atTime(time).atZone(rules.zone()).toInstant();
            Instant end = start.plusSeconds(rules.slotMinutes() * 60L);
            if (!slots.existsByFacilityIdAndStartAt(facility.getId(), start)) {
                slots.save(new FacilitySlot(facility, start, end));
                made++;
            }
            time = time.plusMinutes(rules.slotMinutes());
            if (time.equals(LocalTime.MIDNIGHT)) break; // do not wrap past midnight
        }
        return made;
    }
}
