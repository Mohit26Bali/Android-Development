package com.eventhive.dto.response;

import java.time.Instant;

import com.eventhive.entity.Registration;
import com.eventhive.entity.RegistrationStatus;

/** For the person who registered. eventMoved: the time or venue changed since then. */
public record RegistrationResponse(Long id, String registrationReference, String participantName, String contact, String note,
                                   RegistrationStatus status, Integer placeInLine, boolean eventMoved, Instant registeredAt,
                                   Instant cancelledAt, EventResponse event) {

    public static RegistrationResponse of(Registration r, Integer placeInLine, EventResponse event) {
        return new RegistrationResponse(r.getId(), r.getRegistrationReference(), r.getParticipantName(), r.getContact(), r.getNote(),
                r.getStatus(), placeInLine, r.eventMoved(), r.getRegisteredAt(), r.getCancelledAt(), event);
    }
}
