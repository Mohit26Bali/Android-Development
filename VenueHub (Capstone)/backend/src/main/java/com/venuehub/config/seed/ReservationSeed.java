package com.venuehub.config.seed;

import java.time.LocalDate;
import java.time.LocalTime;

import org.springframework.stereotype.Component;

import com.venuehub.config.BookingProperties;
import com.venuehub.entity.AppUser;
import com.venuehub.entity.Facility;
import com.venuehub.entity.Reservation;
import com.venuehub.repository.AppUserRepository;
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
    private final BookingProperties rules;

    ReservationSeed(AppUserRepository users, FacilityRepository facilities, FacilitySlotRepository slots,
                    ReservationRepository reservations, BookingProperties rules) {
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
        book(member, "Meeting Room A", today.plusDays(1), LocalTime.of(10, 0), 4, "Project review");
        book(member, "Community Hall", today.plusDays(2), LocalTime.of(18, 0), 20, "Dance class");
    }

    // Looks the slot up by facility name, day and start time; skips quietly if it does not exist.
    private void book(AppUser member, String facilityName, LocalDate day, LocalTime time, int attendees, String note) {
        Facility facility = facilities.findAllByOrderByName().stream()
                .filter(f -> f.getName().equals(facilityName)).findFirst().orElse(null);
        if (facility == null) return;
        var start = day.atTime(time).atZone(rules.zone()).toInstant();
        slots.findByFacilityIdAndStartAt(facility.getId(), start)
                .ifPresent(slot -> reservations.save(new Reservation(slot, member, attendees, note)));
    }
}
