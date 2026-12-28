package com.venuehub.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.venuehub.entity.BookingPurpose;
import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilitySlot;
import com.venuehub.exception.FieldProblemException;
import com.venuehub.repository.FacilitySlotRepository;

/**
 * Finds the back-to-back slots a booking of several hours needs.
 *
 * Linked to: ReservationService (asks for the run when booking or moving). Kept separate so that the question
 * "which consecutive slots?" has one answer in one place. It only FINDS slots; whether each one is free, open and
 * unblocked is checked afterwards, under the facility lock, by ReservationService.
 */
@Service
public class SlotRunService {

    private final FacilitySlotRepository slots;

    public SlotRunService(FacilitySlotRepository slots) {
        this.slots = slots;
    }

    /**
     * A booking may be 1 hour up to the facility's own limit (maxHours). When a purpose is given it can only shorten
     * that: a team meeting may be limited to 2 hours in a room that otherwise allows 4.
     */
    public void requireAllowed(Facility facility, int hours, BookingPurpose purpose) {
        int limit = purpose == null ? facility.getMaxHours() : purpose.effectiveMaxHours(facility);
        if (hours < 1 || hours > limit) {
            String message = limit == 1 ? "This is booked one hour at a time"
                    : purpose != null && limit < facility.getMaxHours()
                            ? "A \"" + purpose.getName() + "\" booking can be 1 to " + limit + " hours here"
                            : "You can book 1 to " + limit + " hours here";
            throw new FieldProblemException(HttpStatus.BAD_REQUEST, "hours", message);
        }
    }

    /**
     * `hours` slots in a row, the first one given: each next slot starts exactly when the previous one ends.
     * 409 if one of them does not exist (for example the facility closes before the last hour).
     */
    public List<FacilitySlot> consecutive(Facility facility, FacilitySlot first, int hours) {
        List<FacilitySlot> run = new ArrayList<>(hours);
        run.add(first);
        for (int i = 1; i < hours; i++) {
            FacilitySlot previous = run.get(i - 1);
            run.add(slots.findByFacilityIdAndStartAt(facility.getId(), previous.getEndAt())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                            "That many hours do not fit from this start time. Choose a shorter booking or an earlier start.")));
        }
        return run;
    }
}
