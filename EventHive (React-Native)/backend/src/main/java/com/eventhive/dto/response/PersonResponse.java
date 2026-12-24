package com.eventhive.dto.response;

import java.time.Instant;

import com.eventhive.entity.Registration;
import com.eventhive.entity.RegistrationStatus;

/** Somebody on the organiser's list. */
public record PersonResponse(Long id, String registrationReference, String participantName, String contact, String note,
                             RegistrationStatus status, Instant registeredAt) {

    public static PersonResponse of(Registration r) {
        return new PersonResponse(r.getId(), r.getRegistrationReference(), r.getParticipantName(), r.getContact(), r.getNote(),
                r.getStatus(), r.getRegisteredAt());
    }
}
