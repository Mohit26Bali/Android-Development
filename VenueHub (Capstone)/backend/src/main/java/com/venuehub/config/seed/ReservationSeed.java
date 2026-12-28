package com.venuehub.config.seed;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Component;

import com.venuehub.config.BookingProperties;
import com.venuehub.entity.AppUser;
import com.venuehub.entity.BookingPurpose;
import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilitySlot;
import com.venuehub.entity.Reservation;
import com.venuehub.repository.AppUserRepository;
import com.venuehub.repository.BookingPurposeRepository;
import com.venuehub.repository.FacilityRepository;
import com.venuehub.repository.FacilitySlotRepository;
import com.venuehub.repository.ReservationRepository;

/**
 * Two sample bookings for one team account (Sai Vivek), so the administrator's reservation list is not empty
 * in a demo. Made only if that member has no bookings at all, so it never repeats, and it leaves the other
 * accounts (and the Demo Guest) with nothing, which keeps their screens empty and the booking checks predictable.
 */
@Component
class ReservationSeed {

    private final AppUserRepository users;
    private final FacilityRepository facilities;
    private final FacilitySlotRepository slots;
    private final ReservationRepository reservations;
    private final BookingPurposeRepository purposes;
    private final BookingProperties rules;

    ReservationSeed(AppUserRepository users, FacilityRepository facilities, FacilitySlotRepository slots,
                    ReservationRepository reservations, BookingPurposeRepository purposes, BookingProperties rules) {
        this.purposes = purposes;
        this.users = users;
        this.facilities = facilities;
        this.slots = slots;
        this.reservations = reservations;
        this.rules = rules;
    }

    void run() {
        AppUser member = users.findByEmailIgnoreCase("sai.vivek@venuehub.com").orElse(null);
        if (member == null || reservations.existsByMemberId(member.getId())) return;
        LocalDate today = LocalDate.now(rules.zone());
        book(member, "Meeting Room A", today.plusDays(1), LocalTime.of(10, 0), 1, 4, "Project review", "Team meeting");
        book(member, "Community Hall", today.plusDays(2), LocalTime.of(18, 0), 2, 20, "Dance class", "Class"); // a 2-hour booking
    }

    // Looks the slots up by facility name, day and start time; skips quietly if any of them does not exist.
    private void book(AppUser member, String facilityName, LocalDate day, LocalTime time, int hours, int attendees, String note,
                      String purposeName) {
        Facility facility = facilities.findAllByOrderByName().stream()
                .filter(f -> f.getName().equals(facilityName)).findFirst().orElse(null);
        if (facility == null) return;
        List<FacilitySlot> run = new ArrayList<>();
        var start = day.atTime(time).atZone(rules.zone()).toInstant();
        for (int i = 0; i < hours; i++) {
            var found = slots.findByFacilityIdAndStartAt(facility.getId(), start.plus(Duration.ofMinutes((long) i * rules.slotMinutes())));
            if (found.isEmpty()) return;
            run.add(found.get());
        }
        BookingPurpose purpose = purposes.findAllByOrderByName().stream()
                .filter(p -> p.getName().equals(purposeName)).findFirst().orElse(null);
        // Sample bookings are already confirmed (no payment is asked); the amount is what they would cost.
        reservations.save(new Reservation(facility, member, run, attendees, note, purpose,
                facility.getPricePerHourPaise() * hours, null));
    }
}
