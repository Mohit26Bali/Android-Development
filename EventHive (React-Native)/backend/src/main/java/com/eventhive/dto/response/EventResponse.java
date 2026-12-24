package com.eventhive.dto.response;

import java.time.Instant;

import com.eventhive.entity.Event;
import com.eventhive.entity.EventCategory;
import com.eventhive.entity.EventStatus;
import com.eventhive.entity.RegistrationStatus;

/** mine is null unless the person asking has a seat or waits for one. */
public record EventResponse(Long id, String title, EventCategory category, String description, String venue, Instant startTime,
                            Instant endTime, int capacity, int seatsTaken, int seatsLeft, int waiting, EventStatus status,
                            boolean registrationOpen, String organiser, boolean hosting, Instant createdAt, Mine mine) {

    /** placeInLine only for WAITING. 1 = gets the next free seat. */
    public record Mine(Long id, String registrationReference, RegistrationStatus status, Integer placeInLine) {
    }

    public static EventResponse of(Event e, int taken, int waiting, Long userId, Instant now, Mine mine) {
        return new EventResponse(e.getId(), e.getTitle(), e.getCategory(), e.getDescription(), e.getVenue(), e.getStartTime(),
                e.getEndTime(), e.getCapacity(), taken, Math.max(0, e.getCapacity() - taken), waiting, e.getStatus(),
                e.getStatus() == EventStatus.OPEN && now.isBefore(e.getStartTime()), e.getOrganiser().getName(),
                e.getOrganiser().getId().equals(userId), e.getCreatedAt(), mine);
    }
}
