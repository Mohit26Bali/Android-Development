package com.greencollect.service;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.greencollect.dto.request.BookRequest;
import com.greencollect.dto.response.BookedResponse;
import com.greencollect.dto.response.CollectionResponse;
import com.greencollect.entity.AppUser;
import com.greencollect.entity.CollectionRequest;
import com.greencollect.entity.CollectionStatusHistory;
import com.greencollect.entity.HistoryEvent;
import com.greencollect.entity.Society;
import com.greencollect.entity.Place;
import com.greencollect.entity.RepeatEvery;
import com.greencollect.entity.Role;
import com.greencollect.entity.WasteCategory;
import com.greencollect.exception.InvalidFieldException;
import com.greencollect.repository.CollectionRequestRepository;
import com.greencollect.repository.HistoryRepository;
import com.greencollect.repository.WasteCategoryRepository;

@Service
public class BookingService {

    static final int MAX_DAYS_AHEAD = 90;
    // Without 0, O, 1, I and L, which look alike when read aloud or written down
    private static final String LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

    private final CollectionRequestRepository requests;
    private final HistoryRepository history;
    private final WasteCategoryRepository categories;
    private final AccountService accounts;
    private final PlaceService places;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public BookingService(CollectionRequestRepository requests, HistoryRepository history,
                          WasteCategoryRepository categories, AccountService accounts, PlaceService places, Clock clock) {
        this.requests = requests;
        this.history = history;
        this.categories = categories;
        this.accounts = accounts;
        this.places = places;
        this.clock = clock;
    }

    /** A booking this phone already sent with the same key, so a retry does not create a second one. */
    @Transactional(readOnly = true)
    public Optional<BookedResponse> alreadySent(Long userId, String clientKey) {
        AppUser user = accounts.find(userId);
        return clientKey == null ? Optional.empty() : requests.findByClientKey(clientKey)
                .filter(r -> Objects.equals(r.getRequester() == null ? null : r.getRequester().getId(), userId))
                .map(r -> answer(r, user));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BookedResponse book(Long userId, BookRequest b) {
        AppUser user = accounts.find(userId);
        if (user != null && user.getRole() != Role.RESIDENT) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only residents can book a pickup.");
        }
        checkDate("preferredDate", b.preferredDate(), LocalDate.now(clock));
        RepeatEvery repeat = b.repeatEvery() == null ? RepeatEvery.NONE : b.repeatEvery();
        if (user == null && repeat != RepeatEvery.NONE) {
            throw new InvalidFieldException("repeatEvery", "Sign in to repeat a pickup");
        }
        CollectionRequest r = new CollectionRequest(newReference(), user, user == null ? null : user.getSociety(),
                required("requesterName", b.requesterName(), user == null ? null : user.getName(), "Enter your name"),
                required("contact", b.contact(), user == null ? null : user.getContact(), "Enter a phone number for the collector"),
                b.address().trim(), b.area().trim(), clean(b.instructions()), b.preferredDate(), b.estimatedQuantity(),
                b.quantityUnit(), repeat, b.clientKey(), clock.instant());
        r.setPlace(placeOf(b, r.getSociety()));
        addItems(r, b.items());
        places.find(r.getSociety(), b.preferredDate()).ifPresent(day -> {
            if (requests.existsByPickupDayIdAndRequesterId(day.getId(), user.getId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "You already have a place on that day. Cancel it first if something changed.");
            }
            r.takePlace(day);
        });
        requests.save(r);
        history.save(new CollectionStatusHistory(r, HistoryEvent.CREATED, null, user == null ? null : user.getRole(), null, r.getCreatedAt()));
        return answer(r, user);
    }

    /** Called when a repeating pickup was collected: books the next one. If that day is full, it is booked without a place. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void bookNext(CollectionRequest done) {
        if (done.getRepeatEvery() == RepeatEvery.NONE) {
            return;
        }
        LocalDate date = done.getRepeatEvery().nextAfter(done.getPreferredDate(), LocalDate.now(clock));
        CollectionRequest next = new CollectionRequest(newReference(), done.getRequester(), done.getSociety(),
                done.getRequesterName(), done.getContact(), done.getAddress(), done.getArea(), done.getInstructions(), date,
                done.getEstimatedQuantity(), done.getQuantityUnit(), done.getRepeatEvery(), null, clock.instant());
        next.setPlace(done.getPlace());
        // A material only the collector added is not part of what the resident asked for
        done.getItems().stream().filter(i -> !i.isAddedByCollector())
                .forEach(i -> next.addItem(i.getCategory(), i.getQuantity(), i.getNotes()));
        try {
            places.find(next.getSociety(), date)
                    .filter(day -> !requests.existsByPickupDayIdAndRequesterId(day.getId(), next.getRequester().getId()))
                    .ifPresent(next::takePlace);
        } catch (ResponseStatusException full) {
            // Stays REQUESTED without a place; a collector picks a date
        }
        requests.save(next);
        history.save(new CollectionStatusHistory(next, HistoryEvent.CREATED, null, null, "Repeats " + done.getReference(), next.getCreatedAt()));
    }

    private void addItems(CollectionRequest r, List<BookRequest.Item> items) {
        Set<Long> seen = new HashSet<>();
        for (BookRequest.Item item : items) {
            WasteCategory category = categories.findById(item.categoryId()).filter(WasteCategory::isActive)
                    .orElseThrow(() -> new InvalidFieldException("items", "We do not accept one of these materials"));
            if (!seen.add(category.getId())) {
                throw new InvalidFieldException("items", category.getName() + " is in the list twice");
            }
            r.addItem(category, item.quantity(), clean(item.notes()));
        }
    }

    /** The phone's own position, or the society's if the address is there. Otherwise unknown: a wrong pin is worse than none. */
    private static Place placeOf(BookRequest b, Society society) {
        if ((b.latitude() == null) != (b.longitude() == null)) {
            throw new InvalidFieldException("latitude", "Send both latitude and longitude");
        }
        if (b.latitude() != null) {
            return new Place(b.latitude(), b.longitude());
        }
        boolean atHome = society != null && b.address().toLowerCase(Locale.ROOT).contains(society.getName().toLowerCase(Locale.ROOT));
        return atHome ? society.getPlace() : null;
    }

    static void checkDate(String field, LocalDate date, LocalDate today) {
        if (date.isBefore(today)) {
            throw new InvalidFieldException(field, "This date has already passed");
        }
        if (date.isAfter(today.plusDays(MAX_DAYS_AHEAD))) {
            throw new InvalidFieldException(field, "Choose a date in the next " + MAX_DAYS_AHEAD + " days");
        }
    }

    private BookedResponse answer(CollectionRequest r, AppUser user) {
        String message = r.getPickupDay() != null
                ? "You have a place on " + r.getPreferredDate() + "."
                : "Request received. A collector will confirm the date.";
        return new BookedResponse(message, r.getReference(),
                CollectionResponse.from(r, true, Access.steps(r, user, r.getReference())));
    }

    private static String required(String field, String given, String fromAccount, String message) {
        String value = clean(given) == null ? fromAccount : given.trim();
        if (value == null) {
            throw new InvalidFieldException(field, message);
        }
        return value;
    }

    static String clean(String text) {
        return text == null || text.isBlank() ? null : text.trim();
    }

    private String newReference() {
        StringBuilder s = new StringBuilder("GC-");
        for (int i = 0; i < 8; i++) {
            s.append(LETTERS.charAt(random.nextInt(LETTERS.length())));
        }
        return s.toString();
    }
}
