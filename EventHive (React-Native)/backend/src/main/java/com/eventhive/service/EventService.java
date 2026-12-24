package com.eventhive.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

import org.springframework.data.domain.Limit;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.eventhive.dto.request.EventRequest;
import com.eventhive.dto.response.EventResponse;
import com.eventhive.dto.response.PersonResponse;
import com.eventhive.entity.Event;
import com.eventhive.entity.EventCategory;
import com.eventhive.entity.EventStatus;
import com.eventhive.entity.RegistrationStatus;
import com.eventhive.exception.InvalidFieldException;
import com.eventhive.repository.EventRepository;
import com.eventhive.repository.RegistrationRepository;

/** Finding events, and running them. An organiser only ever touches their own. */
@Service
@Transactional(isolation = Isolation.READ_COMMITTED)
public class EventService {

    private static final Limit MAX_LISTED = Limit.of(200);
    private static final Duration LONGEST = Duration.ofDays(14);

    private final EventRepository events;
    private final RegistrationRepository registrations;
    private final AccountService accounts;
    private final EventViews views;
    private final Seats seats;
    private final Clock clock;

    public EventService(EventRepository events, RegistrationRepository registrations, AccountService accounts, EventViews views,
                        Seats seats, Clock clock) {
        this.events = events;
        this.registrations = registrations;
        this.accounts = accounts;
        this.views = views;
        this.seats = seats;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<EventResponse> upcoming(Long userId, EventCategory category, String search) {
        String words = search == null || search.isBlank() ? null : "%" + search.trim().replaceAll("([!%_])", "!$1") + "%";
        return views.all(events.upcoming(clock.instant(), category, words, MAX_LISTED), userId);
    }

    @Transactional(readOnly = true)
    public EventResponse get(Long userId, Long id) {
        return views.one(events.findById(id).orElseThrow(EventService::notFound), userId);
    }

    @Transactional(readOnly = true)
    public List<EventResponse> hosting(Long userId) {
        return views.all(events.findHostedBy(userId, MAX_LISTED), userId);
    }

    @Transactional(readOnly = true)
    public List<PersonResponse> people(Long userId, Long id) {
        own(events.findById(id).orElseThrow(EventService::notFound), userId);
        return registrations.findPeople(id).stream().map(PersonResponse::of).toList();
    }

    public EventResponse create(Long userId, EventRequest r) {
        Event event = new Event(accounts.require(userId), clock.instant());
        write(event, r);
        return views.one(events.save(event), userId);
    }

    /** More seats go to the people who are waiting, at once. */
    public EventResponse change(Long userId, Long id, EventRequest r) {
        Event event = stillAhead(userId, id);
        int taken = registrations.countByEventIdAndStatus(id, RegistrationStatus.ACTIVE);
        if (r.capacity() < taken) {
            throw new InvalidFieldException("capacity", taken + (taken == 1 ? " person already has a seat" : " people already have a seat"));
        }
        write(event, r);
        seats.fill(event);
        return views.one(event, userId);
    }

    /** People keep their registration, so they can see that the event is off. */
    public EventResponse callOff(Long userId, Long id) {
        Event event = stillAhead(userId, id);
        event.callOff();
        return views.one(event, userId);
    }

    private Event stillAhead(Long userId, Long id) {
        Event event = own(events.lockById(id).orElseThrow(EventService::notFound), userId);
        if (event.getStatus() == EventStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This event was called off.");
        }
        if (!clock.instant().isBefore(event.getStartTime())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This event has already started.");
        }
        return event;
    }

    private void write(Event event, EventRequest r) {
        Instant now = clock.instant();
        if (!r.startTime().isAfter(now)) {
            throw new InvalidFieldException("startTime", "Choose a start that is still ahead");
        }
        if (!r.endTime().isAfter(r.startTime())) {
            throw new InvalidFieldException("endTime", "The end must be after the start");
        }
        if (Duration.between(r.startTime(), r.endTime()).compareTo(LONGEST) > 0) {
            throw new InvalidFieldException("endTime", "An event can last at most 14 days");
        }
        String description = r.description() == null || r.description().isBlank() ? null : r.description().trim();
        event.describe(r.title().trim(), r.category(), description, r.venue().trim(), r.startTime(), r.endTime(), r.capacity());
    }

    private static Event own(Event event, Long userId) {
        if (!event.getOrganiser().getId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the organiser of this event can do that.");
        }
        return event;
    }

    static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found");
    }
}
