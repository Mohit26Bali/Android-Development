package com.eventhive.service;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.eventhive.dto.request.RegistrationRequest;
import com.eventhive.dto.response.EventResponse;
import com.eventhive.dto.response.RegistrationResponse;
import com.eventhive.entity.AppUser;
import com.eventhive.entity.Event;
import com.eventhive.entity.EventStatus;
import com.eventhive.entity.Registration;
import com.eventhive.entity.RegistrationStatus;
import com.eventhive.repository.EventRepository;
import com.eventhive.repository.RegistrationRepository;

/** Getting a seat, waiting for one, and giving it back. Each locks the event first, so seats are never handed out twice. */
@Service
@Transactional(isolation = Isolation.READ_COMMITTED)
public class RegistrationService {

    private final RegistrationRepository registrations;
    private final EventRepository events;
    private final AccountService accounts;
    private final EventViews views;
    private final Seats seats;
    private final Keys keys;
    private final Clock clock;

    public RegistrationService(RegistrationRepository registrations, EventRepository events, AccountService accounts, EventViews views,
                               Seats seats, Keys keys, Clock clock) {
        this.registrations = registrations;
        this.events = events;
        this.accounts = accounts;
        this.views = views;
        this.seats = seats;
        this.keys = keys;
        this.clock = clock;
    }

    /** The answer to a request that arrives a second time. */
    @Transactional(readOnly = true)
    public Optional<RegistrationResponse> alreadySent(Long userId, String clientKey) {
        return clientKey == null ? Optional.empty() : registrations.findByClientKeyAndUserId(clientKey, userId).map(r -> answer(r, userId));
    }

    public RegistrationResponse register(Long userId, Long eventId, RegistrationRequest r) {
        AppUser user = accounts.require(userId);
        Contact contact = Contact.of(r.contact());
        Event event = events.lockById(eventId).orElseThrow(EventService::notFound);
        checkAhead(event, "Registration is closed: this event has already started.");
        if (event.getOrganiser().getId().equals(userId)) {
            throw conflict("You run this event yourself.");
        }
        if (registrations.isRegistered(eventId, userId, contact.key())) {
            throw conflict("You are already registered for this event.");
        }
        boolean seat = seats.left(event) > 0;
        if (!seat && !r.waitlist()) {
            throw conflict("This event is full. You can join the waiting list.");
        }
        String note = r.note() == null || r.note().isBlank() ? null : r.note().trim();
        Registration saved = registrations.saveAndFlush(new Registration(keys.reference(), event, user, r.participantName().trim(),
                contact.text(), contact.key(), note, seat ? RegistrationStatus.ACTIVE : RegistrationStatus.WAITING, r.clientKey(), clock.instant()));
        return answer(saved, userId);
    }

    /** Own registrations only. A contact narrows the list down; somebody else's contact finds nothing. */
    @Transactional(readOnly = true)
    public List<RegistrationResponse> mine(Long userId, String contact) {
        String key = contact == null || contact.isBlank() ? null : Contact.of(contact).key();
        List<Registration> own = registrations.findMine(userId, key);
        Map<Long, EventResponse> seen = views.all(own.stream().map(Registration::getEvent).distinct().toList(), userId).stream()
                .collect(Collectors.toMap(EventResponse::id, Function.identity()));
        return own.stream().map(r -> RegistrationResponse.of(r, views.placeInLine(r), seen.get(r.getEvent().getId()))).toList();
    }

    /** The seat goes to the first person waiting, or becomes free. */
    public RegistrationResponse cancel(Long userId, Long id) {
        Long eventId = registrations.findEventId(id, userId).orElseThrow(RegistrationService::notFound);
        Event event = events.lockById(eventId).orElseThrow(EventService::notFound);
        Registration registration = registrations.findById(id).orElseThrow(RegistrationService::notFound);
        if (registration.getStatus() == RegistrationStatus.CANCELLED) {
            throw conflict("This registration is already cancelled.");
        }
        checkAhead(event, "This event has already started, so there is nothing to cancel.");
        registration.cancel(clock.instant());
        registrations.flush();
        seats.fill(event);
        registrations.flush();
        return answer(registration, userId);
    }

    private RegistrationResponse answer(Registration r, Long userId) {
        return RegistrationResponse.of(r, views.placeInLine(r), views.one(r.getEvent(), userId));
    }

    private void checkAhead(Event event, String started) {
        Instant now = clock.instant();
        if (event.getStatus() == EventStatus.CANCELLED) {
            throw conflict("This event was called off.");
        }
        if (!now.isBefore(event.getStartTime())) {
            throw conflict(started);
        }
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Registration not found");
    }
}
