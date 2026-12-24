package com.greencollect.service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.data.domain.Limit;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.greencollect.dto.response.CollectionResponse;
import com.greencollect.dto.response.DetailsResponse;
import com.greencollect.dto.response.SummaryResponse;
import com.greencollect.entity.AppUser;
import com.greencollect.entity.CollectionRequest;
import com.greencollect.entity.CollectionStatus;
import com.greencollect.repository.CollectionRequestRepository;
import com.greencollect.repository.HistoryRepository;

/** Reading requests: each person gets the list that belongs to their role. */
@Service
@Transactional(readOnly = true)
public class CollectionService {

    private static final Limit MAX_LISTED = Limit.of(200);

    private final CollectionRequestRepository requests;
    private final HistoryRepository history;
    private final AccountService accounts;
    private final Clock clock;
    private final LiveRounds rounds;

    public CollectionService(CollectionRequestRepository requests, HistoryRepository history, AccountService accounts,
                             Clock clock, LiveRounds rounds) {
        this.requests = requests;
        this.history = history;
        this.accounts = accounts;
        this.clock = clock;
        this.rounds = rounds;
    }

    /** Guests: everything, without private details. Residents: their own. Collectors: theirs and free ones. Managers: their society. */
    private record Scope(Long requesterId, Long societyId, Long collectorId) {

        static Scope of(AppUser user) {
            if (user == null) {
                return new Scope(null, null, null);
            }
            return switch (user.getRole()) {
                case RESIDENT -> new Scope(user.getId(), null, null);
                case COLLECTOR -> new Scope(null, null, user.getId());
                case MANAGER -> new Scope(null, user.getSociety().getId(), null);
            };
        }
    }

    public List<CollectionResponse> list(Long userId, CollectionStatus status) {
        AppUser user = accounts.find(userId);
        Scope s = Scope.of(user);
        return requests.search(status, s.requesterId(), s.societyId(), s.collectorId(), MAX_LISTED).stream()
                .map(r -> response(r, user, null)).toList();
    }

    public SummaryResponse summary(Long userId) {
        Scope s = Scope.of(accounts.find(userId));
        Map<CollectionStatus, Long> counts = requests.countByStatus(s.requesterId(), s.societyId(), s.collectorId()).stream()
                .collect(Collectors.toMap(c -> c.getStatus(), c -> c.getTotal()));
        return new SummaryResponse(counts.getOrDefault(CollectionStatus.REQUESTED, 0L),
                counts.getOrDefault(CollectionStatus.SCHEDULED, 0L), counts.getOrDefault(CollectionStatus.COLLECTED, 0L),
                counts.getOrDefault(CollectionStatus.CANCELLED, 0L));
    }

    public DetailsResponse details(Long userId, Long id) {
        return details(requests.findById(id).orElseThrow(CollectionService::notFound), accounts.find(userId), null);
    }

    /** How a guest finds a booking again. A booking made with an account is only shown to that account. */
    public DetailsResponse byReference(String reference) {
        String clean = reference.trim().toUpperCase(Locale.ROOT);
        CollectionRequest r = requests.findByReference(clean).filter(x -> x.getRequester() == null)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No guest booking with this reference"));
        return details(r, null, clean);
    }

    /**
     * A collector's day: what is still to do (also from earlier days) and what is done.
     * During a round, what is still to do is sorted by the closest stop next.
     */
    public List<CollectionResponse> stops(Long userId, LocalDate date) {
        AppUser collector = accounts.require(userId);
        LocalDate day = date == null ? LocalDate.now(clock) : date;
        List<CollectionRequest> all = on(userId, day);
        List<CollectionRequest> sorted = rounds.of(userId).map(p -> {
            List<CollectionRequest> list = new ArrayList<>(RoundOrder.from(p.place(), all.stream().filter(CollectionService::open).toList()));
            all.stream().filter(r -> !open(r)).forEach(list::add);
            return list;
        }).orElse(all);
        return sorted.stream().map(r -> response(r, collector, null)).toList();
    }

    /** Today's stops of a collector that were not collected yet. */
    List<CollectionRequest> stillToDo(Long collectorId) {
        return on(collectorId, LocalDate.now(clock)).stream().filter(CollectionService::open).toList();
    }

    private List<CollectionRequest> on(Long collectorId, LocalDate day) {
        return requests.findStops(collectorId, day, day.atStartOfDay(clock.getZone()).toInstant(),
                day.plusDays(1).atStartOfDay(clock.getZone()).toInstant());
    }

    private static boolean open(CollectionRequest r) {
        return r.getStatus() == CollectionStatus.SCHEDULED;
    }

    DetailsResponse details(CollectionRequest r, AppUser user, String reference) {
        boolean showPrivate = Access.seesPrivate(r, user, reference);
        return new DetailsResponse(response(r, user, reference), history.findByRequestIdOrderById(r.getId()).stream()
                .map(h -> DetailsResponse.HistoryItem.from(h, showPrivate)).toList());
    }

    private static CollectionResponse response(CollectionRequest r, AppUser user, String reference) {
        return CollectionResponse.from(r, Access.seesPrivate(r, user, reference), Access.steps(r, user, reference));
    }

    static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Pickup not found");
    }
}
