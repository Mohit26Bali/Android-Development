package com.eventhive.service;

import java.time.Clock;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import com.eventhive.dto.response.EventResponse;
import com.eventhive.entity.Event;
import com.eventhive.entity.Registration;
import com.eventhive.entity.RegistrationStatus;
import com.eventhive.repository.RegistrationRepository;

/** Adds the seats, and what the person asking has to do with each event. Two queries, however long the list is. */
@Component
public class EventViews {

    private final RegistrationRepository registrations;
    private final Clock clock;

    public EventViews(RegistrationRepository registrations, Clock clock) {
        this.registrations = registrations;
        this.clock = clock;
    }

    EventResponse one(Event event, Long userId) {
        return all(List.of(event), userId).get(0);
    }

    List<EventResponse> all(List<Event> events, Long userId) {
        if (events.isEmpty()) {
            return List.of();
        }
        List<Long> ids = events.stream().map(Event::getId).distinct().toList();
        Map<Long, Map<RegistrationStatus, Integer>> counts = new HashMap<>();
        registrations.count(ids).forEach(c -> counts.computeIfAbsent(c.eventId(), id -> new HashMap<>()).put(c.status(), c.number().intValue()));
        Map<Long, Registration> own = userId == null ? Map.of() : registrations.findCurrent(userId, ids).stream()
                .collect(Collectors.toMap(r -> r.getEvent().getId(), Function.identity(), (a, b) -> a));
        Instant now = clock.instant();
        return events.stream().map(e -> {
            Map<RegistrationStatus, Integer> n = counts.getOrDefault(e.getId(), Map.of());
            Registration r = own.get(e.getId());
            return EventResponse.of(e, n.getOrDefault(RegistrationStatus.ACTIVE, 0), n.getOrDefault(RegistrationStatus.WAITING, 0), userId, now,
                    r == null ? null : new EventResponse.Mine(r.getId(), r.getRegistrationReference(), r.getStatus(), placeInLine(r)));
        }).toList();
    }

    Integer placeInLine(Registration r) {
        return r.getStatus() == RegistrationStatus.WAITING ? registrations.placeInLine(r.getEvent().getId(), r.getId()) : null;
    }
}
