package com.venuehub.service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.venuehub.config.BookingProperties;
import com.venuehub.dto.response.AdminSlotResponse;
import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilityBlock;
import com.venuehub.entity.FacilitySlot;
import com.venuehub.entity.Reservation;
import com.venuehub.repository.FacilityBlockRepository;
import com.venuehub.repository.FacilityRepository;
import com.venuehub.repository.FacilitySlotRepository;
import com.venuehub.repository.ReservationRepository;

/**
 * The administrator's day view of a facility's slots: every hour with what is happening to it.
 *
 * Linked to: AdminController (GET /admin/facilities/{id}/slots). Read-only. It answers "what is the state of this
 * facility on this day?" so the administrator can see whether slots exist, who holds them, and what is blocked, which the
 * members' availability list (free hours only) deliberately does not show.
 */
@Service
public class AdminSlotService {

    private final FacilityRepository facilities;
    private final FacilitySlotRepository slots;
    private final FacilityBlockRepository blocks;
    private final ReservationRepository reservations;
    private final BookingProperties rules;

    public AdminSlotService(FacilityRepository facilities, FacilitySlotRepository slots, FacilityBlockRepository blocks,
                            ReservationRepository reservations, BookingProperties rules) {
        this.facilities = facilities;
        this.slots = slots;
        this.blocks = blocks;
        this.reservations = reservations;
        this.rules = rules;
    }

    /**
     * All slots of the facility on that day (venue time), earliest first. Precedence when several things are true of one
     * hour: BOOKED (a booking holds it, confirmed or awaiting payment), then BLOCKED, then CLOSED (outside opening hours or
     * switched off), then PAST, otherwise FREE.
     */
    @Transactional(readOnly = true)
    public List<AdminSlotResponse> day(Long facilityId, LocalDate date) {
        Facility facility = facilities.findById(facilityId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Facility not found"));
        Instant from = date.atStartOfDay(rules.zone()).toInstant();
        Instant to = date.plusDays(1).atStartOfDay(rules.zone()).toInstant();
        Instant now = Instant.now();

        Map<Long, Reservation> holder = new HashMap<>();
        for (Object[] row : reservations.holdsOfDay(facilityId, from, to)) holder.put((Long) row[0], (Reservation) row[1]);
        List<FacilityBlock> dayBlocks = blocks.findOverlapping(facilityId, from, to);

        return slots.findByFacilityIdAndStartAtGreaterThanEqualAndStartAtLessThanOrderByStartAt(facilityId, from, to).stream()
                .map(s -> describe(facility, s, holder.get(s.getId()), dayBlocks, now))
                .toList();
    }

    private AdminSlotResponse describe(Facility facility, FacilitySlot s, Reservation holder, List<FacilityBlock> dayBlocks, Instant now) {
        if (holder != null) {
            return new AdminSlotResponse(s.getId(), s.getStartAt(), s.getEndAt(), "BOOKED", holder.getId(),
                    holder.getMember().getName(), holder.getStatus().name(), null);
        }
        FacilityBlock block = dayBlocks.stream()
                .filter(b -> b.getStartAt().isBefore(s.getEndAt()) && b.getEndAt().isAfter(s.getStartAt())).findFirst().orElse(null);
        if (block != null) return plain(s, "BLOCKED", block.getReason());
        if (!s.isActive() || !facility.isOpenFor(s.getStartAt(), rules.slotMinutes(), rules.zone())) return plain(s, "CLOSED", null);
        if (!s.getStartAt().isAfter(now)) return plain(s, "PAST", null);
        return plain(s, "FREE", null);
    }

    private static AdminSlotResponse plain(FacilitySlot s, String state, String blockReason) {
        return new AdminSlotResponse(s.getId(), s.getStartAt(), s.getEndAt(), state, null, null, null, blockReason);
    }
}
