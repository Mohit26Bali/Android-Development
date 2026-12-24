package com.greencollect.service;

import java.time.LocalDate;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.greencollect.entity.PickupDay;
import com.greencollect.entity.Society;
import com.greencollect.repository.CollectionRequestRepository;
import com.greencollect.repository.PickupDayRepository;

/** Hands out the places of a pickup day. */
@Service
public class PlaceService {

    private final PickupDayRepository days;
    private final CollectionRequestRepository requests;

    public PlaceService(PickupDayRepository days, CollectionRequestRepository requests) {
        this.days = days;
        this.requests = requests;
    }

    /**
     * The society's pickup day on this date with a free place, or empty if there is no pickup day.
     * 409 when it is full. The day stays locked until the caller's transaction ends, so the last place is given once.
     * The caller must use READ_COMMITTED: otherwise the count would not see a booking that finished while we waited.
     */
    // noRollbackFor: the caller decides what a full day means. For a repeating pickup it is no reason to undo the weigh-in.
    @Transactional(propagation = Propagation.MANDATORY, noRollbackFor = ResponseStatusException.class)
    public Optional<PickupDay> find(Society society, LocalDate date) {
        Optional<PickupDay> day = society == null ? Optional.empty() : days.lockBySocietyAndDate(society.getId(), date);
        day.filter(d -> requests.countByPickupDayId(d.getId()) >= d.getCapacity()).ifPresent(d -> {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The pickup day on " + date + " is full. Please choose another date.");
        });
        return day;
    }
}
