package com.greencollect.service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.greencollect.dto.request.PositionRequest;
import com.greencollect.dto.response.LiveResponse;
import com.greencollect.entity.AppUser;
import com.greencollect.entity.CollectionRequest;
import com.greencollect.entity.CollectionStatus;
import com.greencollect.entity.Place;
import com.greencollect.repository.CollectionRequestRepository;

/** Lets a resident follow the collector: only on the day itself, and only until the pickup is done. */
@Service
@Transactional(readOnly = true)
public class LiveService {

    private final CollectionRequestRepository requests;
    private final CollectionService collections;
    private final AccountService accounts;
    private final LiveRounds rounds;
    private final Clock clock;

    public LiveService(CollectionRequestRepository requests, CollectionService collections, AccountService accounts,
                       LiveRounds rounds, Clock clock) {
        this.requests = requests;
        this.collections = collections;
        this.accounts = accounts;
        this.rounds = rounds;
        this.clock = clock;
    }

    public void report(Long collectorId, PositionRequest p) {
        if (!rounds.report(collectorId, p.roundKey(), new Place(p.latitude(), p.longitude()))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This round has ended.");
        }
    }

    public void end(Long collectorId, String roundKey) {
        rounds.end(collectorId, roundKey);
    }

    public LiveResponse forRequester(Long userId, Long id) {
        CollectionRequest r = requests.findById(id).orElseThrow(CollectionService::notFound);
        AppUser user = accounts.find(userId);
        // Not the manager either: following somebody at work needs a reason, and only the waiting resident has one
        if (user == null || r.getRequester() == null || !r.getRequester().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the person who booked can follow this pickup.");
        }
        return live(r);
    }

    public LiveResponse forGuest(String reference) {
        return live(requests.findByReference(reference.trim().toUpperCase(Locale.ROOT)).filter(r -> r.getRequester() == null)
                .orElseThrow(CollectionService::notFound));
    }

    private LiveResponse live(CollectionRequest r) {
        if (r.getStatus() != CollectionStatus.SCHEDULED || r.getScheduledDate().isAfter(LocalDate.now(clock))) {
            return LiveResponse.OFF;
        }
        return rounds.of(r.getCollector().getId()).map(p -> {
            long seconds = rounds.age(p).toSeconds();
            Long metres = null;
            Integer before = null;
            if (r.getPlace() != null) {
                metres = Math.round(p.place().metresTo(r.getPlace()));
                List<Long> order = RoundOrder.from(p.place(), collections.stillToDo(r.getCollector().getId())).stream()
                        .map(CollectionRequest::getId).toList();
                before = order.indexOf(r.getId());
            }
            return new LiveResponse(seconds > LiveRounds.FRESH.toSeconds() ? LiveResponse.State.LOST : LiveResponse.State.LIVE,
                    p.place().latitude(), p.place().longitude(), seconds, metres, before);
        }).orElse(LiveResponse.OFF);
    }
}
