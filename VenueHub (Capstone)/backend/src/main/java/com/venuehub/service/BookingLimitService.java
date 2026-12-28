package com.venuehub.service;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.venuehub.config.BookingProperties;
import com.venuehub.dto.response.LimitUsageResponse;
import com.venuehub.repository.ReservationRepository;

/**
 * The weekly, monthly and yearly booking limits.
 *
 * Linked to: ReservationService (asks check() before saving a booking or a move), ReservationController (usage()).
 * Why separate: the counting of calendar periods is its own small job; keeping it out of ReservationService
 * keeps that class about booking. A limit of 0 is off. Periods are calendar periods in venue time (a week runs
 * Monday to Sunday), and a booking counts in the period of its SLOT, not of the day it was made. Cancelled
 * bookings do not count, so cancelling frees the allowance.
 */
@Service
public class BookingLimitService {

    /** The three kinds of period, widest last. */
    private enum Period { WEEK, MONTH, YEAR }

    /** A calendar period: first day and last day, both included. */
    private record Window(Period period, LocalDate first, LocalDate last) { }

    private final ReservationRepository reservations;
    private final BookingProperties rules;

    public BookingLimitService(ReservationRepository reservations, BookingProperties rules) {
        this.reservations = reservations;
        this.rules = rules;
    }

    /**
     * Refuses (409) if the member already holds the allowed number of confirmed bookings in any period that
     * contains the slot. excludeReservationId is the booking being moved, so it does not count against itself.
     */
    @Transactional(readOnly = true)
    public void check(Long memberId, Instant slotStart, Long excludeReservationId) {
        LocalDate day = slotStart.atZone(rules.zone()).toLocalDate();
        for (Period period : Period.values()) {
            int limit = limitOf(period);
            if (limit <= 0) continue; // this limit is switched off
            Window window = windowOf(period, day);
            if (used(memberId, window, excludeReservationId) >= limit) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "You have reached the limit of " + limit
                        + (limit == 1 ? " booking" : " bookings") + " for " + labelOf(window)
                        + ". Pick a day in another " + period.name().toLowerCase(Locale.ENGLISH) + ", or cancel one.");
            }
        }
    }

    /** The member's use of each switched-on limit, for the current week, month and year in venue time. */
    @Transactional(readOnly = true)
    public List<LimitUsageResponse> usage(Long memberId) {
        LocalDate today = LocalDate.now(rules.zone());
        List<LimitUsageResponse> result = new ArrayList<>();
        for (Period period : Period.values()) {
            int limit = limitOf(period);
            if (limit <= 0) continue;
            Window window = windowOf(period, today);
            result.add(new LimitUsageResponse(period.name(), labelOf(window), (int) used(memberId, window, null), limit));
        }
        return result;
    }

    private long used(Long memberId, Window window, Long excludeReservationId) {
        Instant from = window.first().atStartOfDay(rules.zone()).toInstant();
        Instant to = window.last().plusDays(1).atStartOfDay(rules.zone()).toInstant();
        return reservations.countConfirmedInWindow(memberId, from, to, excludeReservationId);
    }

    private int limitOf(Period period) {
        return switch (period) {
            case WEEK -> rules.limitPerWeek();
            case MONTH -> rules.limitPerMonth();
            case YEAR -> rules.limitPerYear();
        };
    }

    private static Window windowOf(Period period, LocalDate day) {
        return switch (period) {
            case WEEK -> {
                LocalDate monday = day.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
                yield new Window(period, monday, monday.plusDays(6));
            }
            case MONTH -> {
                LocalDate first = day.withDayOfMonth(1);
                yield new Window(period, first, first.plusMonths(1).minusDays(1));
            }
            case YEAR -> {
                LocalDate first = day.withDayOfYear(1);
                yield new Window(period, first, first.plusYears(1).minusDays(1));
            }
        };
    }

    private static String labelOf(Window window) {
        LocalDate first = window.first();
        return switch (window.period()) {
            case WEEK -> "the week of " + first.getDayOfMonth() + " " + first.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            case MONTH -> first.getMonth().getDisplayName(TextStyle.FULL, Locale.ENGLISH) + " " + first.getYear();
            case YEAR -> "the year " + first.getYear();
        };
    }
}
