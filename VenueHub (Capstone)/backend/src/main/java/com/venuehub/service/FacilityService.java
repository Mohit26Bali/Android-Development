package com.venuehub.service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.venuehub.config.BookingProperties;
import com.venuehub.dto.response.FacilityResponse;
import com.venuehub.dto.response.SlotResponse;
import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilityBlock;
import com.venuehub.entity.FacilitySlot;
import com.venuehub.repository.FacilityBlockRepository;
import com.venuehub.repository.FacilityRepository;
import com.venuehub.repository.FacilitySlotRepository;
import com.venuehub.repository.ReservationRepository;

@Service
public class FacilityService {

    private final FacilityRepository facilities;
    private final FacilitySlotRepository slots;
    private final FacilityBlockRepository blocks;
    private final ReservationRepository reservations;
    private final BookingProperties rules;

    public FacilityService(FacilityRepository facilities, FacilitySlotRepository slots,
                           FacilityBlockRepository blocks, ReservationRepository reservations,
                           BookingProperties rules) {
        this.facilities = facilities;
        this.slots = slots;
        this.blocks = blocks;
        this.reservations = reservations;
        this.rules = rules;
    }

    @Transactional(readOnly = true)
    public List<FacilityResponse> list() {
        return facilities.findByActiveTrueOrderByName().stream().map(FacilityResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public FacilityResponse get(Long id) {
        return FacilityResponse.from(activeFacility(id));
    }

    /**
     * The slots a member can book on a date: inside opening hours, not started, not blocked and not
     * already booked. Nothing here says who booked what. forReservationId (optional) is the member's own booking that
     * is about to be moved: its hours are then offered as free too.
     */
    @Transactional(readOnly = true)
    public List<SlotResponse> availability(Long facilityId, LocalDate date, Long forReservationId, Long memberId) {
        Facility facility = activeFacility(facilityId);
        if (date.isBefore(LocalDate.now(rules.zone()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose today or a later date");
        }
        Instant from = date.atStartOfDay(rules.zone()).toInstant();
        Instant to = date.plusDays(1).atStartOfDay(rules.zone()).toInstant();
        Instant now = Instant.now();

        Set<Long> booked = new java.util.HashSet<>(reservations.bookedSlotIds(facilityId, from, to));
        // When a member is choosing a new time for THEIR OWN booking, that booking's own hours count as free (the server
        // allows a move onto overlapping hours). Someone else's booking, or none, changes nothing and reveals nothing.
        if (forReservationId != null && memberId != null) {
            reservations.findById(forReservationId)
                    .filter(r -> r.getMember().getId().equals(memberId) && r.getFacility().getId().equals(facilityId)
                            && r.getStatus() == com.venuehub.entity.ReservationStatus.CONFIRMED)
                    .ifPresent(r -> r.getHours().forEach(h -> booked.remove(h.getSlot().getId())));
        }
        List<FacilityBlock> dayBlocks = blocks.findOverlapping(facilityId, from, to);

        return slots.findByFacilityIdAndActiveTrueAndStartAtGreaterThanEqualAndStartAtLessThanOrderByStartAt(
                        facilityId, from, to).stream()
                .filter(s -> s.getStartAt().isAfter(now))
                .filter(s -> facility.isOpenFor(s.getStartAt(), rules.slotMinutes(), rules.zone()))
                .filter(s -> !booked.contains(s.getId()))
                .filter(s -> dayBlocks.stream().noneMatch(b -> overlaps(b, s)))
                .map(SlotResponse::from)
                .toList();
    }

    private static boolean overlaps(FacilityBlock block, FacilitySlot slot) {
        return block.getStartAt().isBefore(slot.getEndAt()) && block.getEndAt().isAfter(slot.getStartAt());
    }

    private Facility activeFacility(Long id) {
        return facilities.findById(id).filter(Facility::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Facility not found"));
    }
}
