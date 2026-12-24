package com.eventhive.service;

import org.springframework.stereotype.Component;

import com.eventhive.entity.Event;
import com.eventhive.entity.Registration;
import com.eventhive.entity.RegistrationStatus;
import com.eventhive.repository.RegistrationRepository;

/** Counts and hands out seats. Only call this while the event's row is locked. */
@Component
class Seats {

    private final RegistrationRepository registrations;

    Seats(RegistrationRepository registrations) {
        this.registrations = registrations;
    }

    int left(Event event) {
        return event.getCapacity() - registrations.countByEventIdAndStatus(event.getId(), RegistrationStatus.ACTIVE);
    }

    /** Free seats go to whoever has waited longest. */
    void fill(Event event) {
        int left = left(event);
        if (left > 0) {
            registrations.findWaiting(event.getId()).stream().limit(left).forEach(Registration::giveSeat);
        }
    }
}
