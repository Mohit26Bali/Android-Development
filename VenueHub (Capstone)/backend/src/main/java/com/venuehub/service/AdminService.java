package com.venuehub.service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.venuehub.config.BookingProperties;
import com.venuehub.dto.request.BlockRequest;
import com.venuehub.dto.request.CreateSlotsRequest;
import com.venuehub.dto.response.BlockResponse;
import com.venuehub.dto.response.PageResponse;
import com.venuehub.dto.response.ReservationResponse;
import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilityBlock;
import com.venuehub.entity.ReservationStatus;
import com.venuehub.repository.FacilityBlockRepository;
import com.venuehub.repository.FacilityRepository;
import com.venuehub.repository.ReservationRepository;

@Service
public class AdminService {

    private static final int MAX_PAGE_SIZE = 50;

    private final FacilityRepository facilities;
    private final FacilityBlockRepository blocks;
    private final ReservationRepository reservations;
    private final ReservationService reservationService;
    private final SlotGenerator slotGenerator;
    private final BookingProperties rules;

    public AdminService(FacilityRepository facilities, FacilityBlockRepository blocks,
                        ReservationRepository reservations, ReservationService reservationService,
                        SlotGenerator slotGenerator, BookingProperties rules) {
        this.facilities = facilities;
        this.blocks = blocks;
        this.reservations = reservations;
        this.reservationService = reservationService;
        this.slotGenerator = slotGenerator;
        this.rules = rules;
    }

    /**
     * Blocks a facility for a period. The facility row is locked, like when booking, so a block and a
     * booking made at the same moment cannot both succeed. A block never cancels a confirmed booking
     * by itself: if one overlaps, the admin gets 409.
     */
    @Transactional
    public BlockResponse block(BlockRequest request, Long adminId) {
        if (!request.endAt().isAfter(request.startAt())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The end time must be after the start time");
        }
        Facility facility = facilities.findByIdForUpdate(request.facilityId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Facility not found"));
        if (reservations.countConfirmedOverlapping(facility.getId(), request.startAt(), request.endAt()) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "A confirmed booking falls inside this period. Choose another time.");
        }
        FacilityBlock saved = blocks.save(new FacilityBlock(facility, request.startAt(), request.endAt(),
                request.reason().trim(), adminId));
        return BlockResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<BlockResponse> blocks(Long facilityId) {
        return blocks.findByFacilityIdOrderByStartAtDesc(facilityId).stream().map(BlockResponse::from).toList();
    }

    /** Removes a block, so the period can be booked again. */
    @Transactional
    public void removeBlock(Long blockId) {
        FacilityBlock block = blocks.findById(blockId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Block not found"));
        blocks.delete(block);
    }

    /** All reservations, newest slot first, optionally for one status or one date. */
    @Transactional(readOnly = true)
    public PageResponse<ReservationResponse> reservations(ReservationStatus status, LocalDate date, int page, int size) {
        Instant from = date == null ? null : date.atStartOfDay(rules.zone()).toInstant();
        Instant to = date == null ? null : date.plusDays(1).atStartOfDay(rules.zone()).toInstant();
        var result = reservations.search(status, from, to,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE)));
        return PageResponse.from(result.map(r -> reservationService.toResponse(r, true)));
    }

    /** Makes slots for one day, or for several days in a row. Returns how many new ones were made. */
    @Transactional
    public int createSlots(CreateSlotsRequest request) {
        if (request.date().isBefore(LocalDate.now(rules.zone()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose today or a later date");
        }
        Facility facility = facilities.findById(request.facilityId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Facility not found"));
        int made = 0;
        int days = request.days() == null ? 1 : request.days();
        for (int i = 0; i < days; i++) made += slotGenerator.generate(facility, request.date().plusDays(i));
        return made;
    }
}
