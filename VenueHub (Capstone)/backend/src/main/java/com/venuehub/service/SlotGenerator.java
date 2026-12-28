package com.venuehub.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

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

    /**
     * Returns how many new slots were made.
     * synchronized: the start-up seeder, the hourly top-up job and an administrator's request can all ask for the same
     * day at once. Taking turns inside this one backend stops them racing to make the same slot (the unique key on
     * facility + start is still the final guard, and a caller that loses that race just sees the slot already there).
     */
    public synchronized int generate(Facility facility, LocalDate date) {
        // One query for what the day already has, instead of one per slot: with 60 days of slots kept ready for every
        // facility, the hourly top-up would otherwise ask the database thousands of questions.
        Instant dayStart = date.atStartOfDay(rules.zone()).toInstant();
        Instant dayEnd = date.plusDays(1).atStartOfDay(rules.zone()).toInstant();
        Set<Instant> existing = new HashSet<>();
        for (FacilitySlot slot : slots.findByFacilityIdAndStartAtGreaterThanEqualAndStartAtLessThanOrderByStartAt(facility.getId(), dayStart, dayEnd)) {
            existing.add(slot.getStartAt());
        }
        List<FacilitySlot> missing = new ArrayList<>();
        LocalTime time = facility.getOpeningTime();
        while (!time.plusMinutes(rules.slotMinutes()).isAfter(facility.getClosingTime())) {
            Instant start = date.atTime(time).atZone(rules.zone()).toInstant();
            if (!existing.contains(start)) missing.add(new FacilitySlot(facility, start, start.plusSeconds(rules.slotMinutes() * 60L)));
            time = time.plusMinutes(rules.slotMinutes());
            if (time.equals(LocalTime.MIDNIGHT)) break; // do not wrap past midnight
        }
        if (!missing.isEmpty()) slots.saveAll(missing);
        return missing.size();
    }
}
