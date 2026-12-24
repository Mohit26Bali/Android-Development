package com.greencollect.service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.greencollect.dto.request.PickupDayRequest;
import com.greencollect.dto.response.CollectorResponse;
import com.greencollect.dto.response.PickupDayResponse;
import com.greencollect.entity.AppUser;
import com.greencollect.entity.PickupDay;
import com.greencollect.entity.Role;
import com.greencollect.exception.InvalidFieldException;
import com.greencollect.repository.AppUserRepository;
import com.greencollect.repository.CollectionRequestRepository;
import com.greencollect.repository.PickupDayRepository;

@Service
public class PickupDayService {

    private final PickupDayRepository days;
    private final CollectionRequestRepository requests;
    private final AppUserRepository users;
    private final AccountService accounts;
    private final Clock clock;

    public PickupDayService(PickupDayRepository days, CollectionRequestRepository requests, AppUserRepository users,
                            AccountService accounts, Clock clock) {
        this.days = days;
        this.requests = requests;
        this.users = users;
        this.accounts = accounts;
        this.clock = clock;
    }

    /** From today on: a collector's own days, or the days of a resident's or manager's society. */
    @Transactional(readOnly = true)
    public List<PickupDayResponse> upcoming(Long userId) {
        AppUser user = accounts.require(userId);
        boolean collector = user.getRole() == Role.COLLECTOR;
        return days.findUpcoming(LocalDate.now(clock), collector ? null : user.getSociety().getId(), collector ? userId : null)
                .stream().map(this::response).toList();
    }

    @Transactional
    public PickupDayResponse add(Long managerId, PickupDayRequest request) {
        AppUser manager = accounts.require(managerId);
        BookingService.checkDate("date", request.date(), LocalDate.now(clock));
        AppUser collector = users.findById(request.collectorId()).filter(u -> u.getRole() == Role.COLLECTOR)
                .orElseThrow(() -> new InvalidFieldException("collectorId", "Choose a collector from the list"));
        if (days.existsBySocietyIdAndDate(manager.getSociety().getId(), request.date())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "There is already a pickup day on that date.");
        }
        return response(days.saveAndFlush(new PickupDay(manager.getSociety(), request.date(), collector, request.capacity())));
    }

    /** Only a day that nobody has booked can be removed. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void remove(Long managerId, Long dayId) {
        Long societyId = accounts.require(managerId).getSociety().getId();
        PickupDay day = days.lockById(dayId).filter(d -> d.getSociety().getId().equals(societyId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pickup day not found"));
        int taken = requests.countByPickupDayId(dayId);
        if (taken > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, taken == 1
                    ? "1 home has booked this day, so it cannot be removed." : taken + " homes have booked this day, so it cannot be removed.");
        }
        days.delete(day);
    }

    @Transactional(readOnly = true)
    public List<CollectorResponse> collectors() {
        return users.findByRoleOrderByName(Role.COLLECTOR).stream().map(u -> new CollectorResponse(u.getId(), u.getName())).toList();
    }

    private PickupDayResponse response(PickupDay day) {
        return PickupDayResponse.from(day, requests.countByPickupDayId(day.getId()));
    }
}
