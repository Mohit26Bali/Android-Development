package com.greencollect.service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.greencollect.dto.request.MissedRequest;
import com.greencollect.dto.request.UpdateStatusRequest;
import com.greencollect.dto.request.WeighInRequest;
import com.greencollect.dto.response.DetailsResponse;
import com.greencollect.entity.AppUser;
import com.greencollect.entity.CollectionRequest;
import com.greencollect.entity.CollectionStatus;
import com.greencollect.entity.CollectionStatusHistory;
import com.greencollect.entity.HistoryEvent;
import com.greencollect.entity.PickupDay;
import com.greencollect.entity.Role;
import com.greencollect.entity.WasteCategory;
import com.greencollect.exception.InvalidFieldException;
import com.greencollect.repository.CollectionRequestRepository;
import com.greencollect.repository.HistoryRepository;
import com.greencollect.repository.PickupDayRepository;
import com.greencollect.repository.WasteCategoryRepository;

/** Changes a request. Every change writes a history row in the same transaction. */
@Service
@Transactional(isolation = Isolation.READ_COMMITTED)
public class StatusService {

    private static final Map<CollectionStatus, String> WORDS = Map.of(CollectionStatus.REQUESTED, "requested",
            CollectionStatus.SCHEDULED, "scheduled", CollectionStatus.COLLECTED, "collected", CollectionStatus.CANCELLED, "cancelled");

    private final CollectionRequestRepository requests;
    private final HistoryRepository history;
    private final WasteCategoryRepository categories;
    private final PickupDayRepository days;
    private final AccountService accounts;
    private final PlaceService places;
    private final BookingService bookings;
    private final CollectionService collections;
    private final Clock clock;

    public StatusService(CollectionRequestRepository requests, HistoryRepository history, WasteCategoryRepository categories,
                         PickupDayRepository days, AccountService accounts, PlaceService places, BookingService bookings,
                         CollectionService collections, Clock clock) {
        this.requests = requests;
        this.history = history;
        this.categories = categories;
        this.days = days;
        this.accounts = accounts;
        this.places = places;
        this.bookings = bookings;
        this.collections = collections;
        this.clock = clock;
    }

    /** The brief's status call. COLLECTED without weights is allowed, but then the pickup counts as "not weighed". */
    public DetailsResponse move(Long userId, Long id, UpdateStatusRequest request) {
        AppUser user = accounts.find(userId);
        CollectionRequest r = lock(id);
        CollectionStatus to = request.status();
        CollectionStatus from = r.getStatus();
        checkPerson(r, to, user, request.reference());
        checkStep(from, to);
        switch (to) {
            case SCHEDULED -> schedule(r, request.date() == null ? r.getPreferredDate() : request.date(), user);
            case COLLECTED -> collect(r);
            default -> r.cancel();
        }
        record(r, HistoryEvent.MOVED, from, user, request.note());
        return collections.details(r, user, request.reference());
    }

    /** Stores the weights and marks the pickup collected, both or neither. Sending it twice (same clientKey) is harmless. */
    public DetailsResponse weighIn(Long userId, Long id, WeighInRequest request) {
        AppUser user = accounts.require(userId);
        CollectionRequest r = lock(id);
        checkPerson(r, CollectionStatus.COLLECTED, user, null);
        if (request.clientKey() != null && request.clientKey().equals(r.getWeighKey())) {
            return collections.details(r, user, null);
        }
        checkStep(r.getStatus(), CollectionStatus.COLLECTED);
        if (request.weights().stream().allMatch(x -> x.kg().signum() == 0)) {
            throw new InvalidFieldException("weights", "At least one material must weigh more than 0");
        }
        Set<Long> seen = new HashSet<>();
        for (WeighInRequest.Weight x : request.weights()) {
            WasteCategory category = categories.findById(x.categoryId())
                    .orElseThrow(() -> new InvalidFieldException("weights", "Unknown material"));
            if (!seen.add(category.getId())) {
                throw new InvalidFieldException("weights", category.getName() + " is in the list twice");
            }
            r.weigh(category, x.kg());
        }
        r.setWeighKey(request.clientKey());
        CollectionStatus from = r.getStatus();
        collect(r);
        record(r, HistoryEvent.MOVED, from, user, request.note());
        return collections.details(r, user, null);
    }

    /** The collector could not pick it up. The request stays scheduled, on a new date. */
    public DetailsResponse missed(Long userId, Long id, MissedRequest request) {
        AppUser user = accounts.require(userId);
        CollectionRequest r = lock(id);
        checkPerson(r, CollectionStatus.COLLECTED, user, null);
        if (r.getStatus() != CollectionStatus.SCHEDULED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only a scheduled pickup can be missed. This one is " + WORDS.get(r.getStatus()) + ".");
        }
        LocalDate old = r.getScheduledDate();
        BookingService.checkDate("newDate", request.newDate(), LocalDate.now(clock));
        if (!request.newDate().isAfter(old)) {
            throw new InvalidFieldException("newDate", "Choose a date after " + old);
        }
        r.missed(request.newDate(), dayFor(r, request.newDate(), user));
        String note = BookingService.clean(request.note());
        record(r, HistoryEvent.MISSED, r.getStatus(), user, "Moved from " + old + " to " + request.newDate() + (note == null ? "" : ". " + note));
        return collections.details(r, user, null);
    }

    /** Confirms everybody who booked a place on this day. Returns how many. */
    public int scheduleDay(Long userId, Long dayId) {
        AppUser user = accounts.require(userId);
        PickupDay day = days.findById(dayId).filter(d -> d.getCollector().getId().equals(userId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pickup day not found"));
        if (day.getDate().isBefore(LocalDate.now(clock))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This day has already passed.");
        }
        int confirmed = 0;
        for (Long id : requests.findIdsOnDay(dayId, CollectionStatus.REQUESTED)) {
            CollectionRequest r = lock(id);
            if (r.getStatus() == CollectionStatus.REQUESTED) { // it may have been cancelled a moment ago
                r.schedule(day.getDate(), day, user);
                record(r, HistoryEvent.MOVED, CollectionStatus.REQUESTED, user, null);
                confirmed++;
            }
        }
        return confirmed;
    }

    private void schedule(CollectionRequest r, LocalDate date, AppUser collector) {
        BookingService.checkDate("date", date, LocalDate.now(clock));
        r.schedule(date, dayFor(r, date, collector), collector);
    }

    // Keeps the place it has, or takes one if this collector visits the society on that date anyway
    private PickupDay dayFor(CollectionRequest r, LocalDate date, AppUser collector) {
        PickupDay held = r.getPickupDay();
        if (held != null && held.getDate().equals(date)) {
            return held;
        }
        boolean visits = r.getSociety() != null && days.existsBySocietyIdAndDateAndCollectorId(r.getSociety().getId(), date, collector.getId());
        return visits ? places.find(r.getSociety(), date).orElse(null) : null;
    }

    private void collect(CollectionRequest r) {
        r.collect(clock.instant());
        bookings.bookNext(r);
    }

    private CollectionRequest lock(Long id) {
        return requests.lockById(id).orElseThrow(CollectionService::notFound);
    }

    private void record(CollectionRequest r, HistoryEvent event, CollectionStatus from, AppUser user, String note) {
        history.save(new CollectionStatusHistory(r, event, from, user == null ? null : user.getRole(), BookingService.clean(note), clock.instant()));
    }

    // Before checkStep, so a stranger learns nothing about the state of the request
    private static void checkPerson(CollectionRequest r, CollectionStatus to, AppUser user, String reference) {
        // Nobody can move a request back to REQUESTED; checkStep says so to whoever is involved
        boolean allowed = to == CollectionStatus.REQUESTED ? Access.seesPrivate(r, user, reference) : Access.may(r, to, user, reference);
        if (!allowed && user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in to continue.");
        }
        if (!allowed) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, user.getRole() == Role.COLLECTOR
                    ? "This pickup is not assigned to you." : "You are not allowed to do that.");
        }
    }

    private static void checkStep(CollectionStatus from, CollectionStatus to) {
        if (from.next().contains(to)) {
            return;
        }
        String message;
        if (from == to) {
            message = "This pickup is already " + WORDS.get(from) + ".";
        } else if (from.next().isEmpty()) {
            message = "This pickup is " + WORDS.get(from) + " and can no longer be changed.";
        } else {
            message = "A pickup that is " + WORDS.get(from) + " cannot become " + WORDS.get(to) + ". The next step is " + WORDS.get(from.next().get(0)) + ".";
        }
        throw new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}
