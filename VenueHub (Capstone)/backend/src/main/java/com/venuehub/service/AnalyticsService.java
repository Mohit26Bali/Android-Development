package com.venuehub.service;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.venuehub.config.BookingProperties;
import com.venuehub.dto.response.ActivityResponse;
import com.venuehub.dto.response.AnalyticsResponse;
import com.venuehub.dto.response.AnalyticsResponse.Day;
import com.venuehub.dto.response.AnalyticsResponse.TopFacility;
import com.venuehub.dto.response.AnalyticsResponse.TypeShare;
import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilityType;
import com.venuehub.entity.Reservation;
import com.venuehub.entity.ReservationStatus;
import com.venuehub.repository.FacilityRepository;
import com.venuehub.repository.ReservationRepository;

/**
 * The numbers behind the administrator's dashboard and a member's "My activity" card. Read-only.
 *
 * Everything is worked out in Java from the reservations of the window (a few hundred rows at most), so the day boundaries
 * follow the BUSINESS timezone (Asia/Kolkata), not the database's. "Booked" means CONFIRMED only.
 *
 * Linked to: AdminController (analytics), ReservationController (my activity), ReservationRepository.
 */
@Service
public class AnalyticsService {

    private final ReservationRepository reservations;
    private final FacilityRepository facilities;
    private final BookingProperties rules;

    public AnalyticsService(ReservationRepository reservations, FacilityRepository facilities, BookingProperties rules) {
        this.reservations = reservations;
        this.facilities = facilities;
        this.rules = rules;
    }

    @Transactional(readOnly = true)
    public AnalyticsResponse dashboard(int daysRequested) {
        int days = Math.max(7, Math.min(90, daysRequested));
        LocalDate today = LocalDate.now(rules.zone());
        Instant now = Instant.now();
        Instant from = today.minusDays(days - 1L).atStartOfDay(rules.zone()).toInstant();
        Instant to = today.plusDays(1).atStartOfDay(rules.zone()).toInstant();
        List<Reservation> window = reservations.startingBetween(from, to);
        List<Reservation> booked = window.stream().filter(r -> r.getStatus() == ReservationStatus.CONFIRMED).toList();

        // daily bookings and revenue, every day present (zero when quiet)
        Map<LocalDate, long[]> perDay = new HashMap<>();
        for (Reservation r : booked) {
            long[] cell = perDay.computeIfAbsent(r.getStartAt().atZone(rules.zone()).toLocalDate(), d -> new long[2]);
            cell[0]++;
            cell[1] += r.getAmountPaise();
        }
        List<Day> daily = new ArrayList<>();
        for (int i = days - 1; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            long[] cell = perDay.getOrDefault(d, new long[2]);
            daily.add(new Day(d.toString(), cell[0], cell[1]));
        }

        // ranking of facilities in the window
        Map<Facility, List<Reservation>> byFacility = booked.stream().collect(Collectors.groupingBy(Reservation::getFacility));
        List<TopFacility> top = byFacility.entrySet().stream()
                .map(e -> new TopFacility(e.getKey().getId(), e.getKey().getName(), e.getKey().getType().name(), e.getValue().size(),
                        round(e.getValue().stream().mapToDouble(AnalyticsService::hoursOf).sum()), e.getValue().stream().mapToLong(Reservation::getAmountPaise).sum()))
                .sorted(Comparator.comparingLong(TopFacility::bookings).reversed().thenComparing(TopFacility::name))
                .limit(5).toList();

        EnumMap<FacilityType, Long> types = new EnumMap<>(FacilityType.class);
        for (FacilityType t : FacilityType.values()) types.put(t, 0L);
        booked.forEach(r -> types.merge(r.getFacility().getType(), 1L, Long::sum));

        // which hours of the day are booked most (each booked hour counts once)
        int[] hourCounts = new int[24];
        for (Reservation r : booked) {
            Instant t = r.getStartAt();
            while (t.isBefore(r.getEndAt())) {
                hourCounts[t.atZone(rules.zone()).getHour()]++;
                t = t.plus(Duration.ofMinutes(rules.slotMinutes()));
            }
        }

        // this month's revenue and today's count
        YearMonth month = YearMonth.from(today);
        Instant monthFrom = month.atDay(1).atStartOfDay(rules.zone()).toInstant();
        Instant monthTo = month.plusMonths(1).atDay(1).atStartOfDay(rules.zone()).toInstant();
        long revenueMonth = reservations.startingBetween(monthFrom, monthTo).stream()
                .filter(r -> r.getStatus() == ReservationStatus.CONFIRMED).mapToLong(Reservation::getAmountPaise).sum();
        long today0 = booked.stream().filter(r -> r.getStartAt().atZone(rules.zone()).toLocalDate().equals(today)).count();
        long upcoming = reservations.startingBetween(now, now.plus(Duration.ofDays(400))).stream().filter(r -> r.getStatus() == ReservationStatus.CONFIRMED).count();

        // utilisation: booked hours of the last 7 days over the opening hours on offer in those 7 days
        Instant weekFrom = today.minusDays(6).atStartOfDay(rules.zone()).toInstant();
        double bookedHours = booked.stream().filter(r -> !r.getStartAt().isBefore(weekFrom)).mapToDouble(AnalyticsService::hoursOf).sum();
        double offered = facilities.findByActiveTrueOrderByName().stream()
                .mapToDouble(f -> Duration.between(f.getOpeningTime(), f.getClosingTime()).toMinutes() / 60.0 * 7).sum();
        int utilisation = offered == 0 ? 0 : (int) Math.min(100, Math.round(bookedHours / offered * 100));

        return new AnalyticsResponse(days, today0, upcoming, reservations.countByStatus(ReservationStatus.PENDING_PAYMENT), revenueMonth,
                booked.stream().mapToLong(Reservation::getAmountPaise).sum(), utilisation,
                booked.stream().map(r -> r.getMember().getId()).distinct().count(),
                window.stream().filter(r -> r.getStatus() == ReservationStatus.CANCELLED).count(),
                daily, top, types.entrySet().stream().map(e -> new TypeShare(e.getKey().name(), e.getValue())).toList(),
                java.util.Arrays.stream(hourCounts).boxed().toList());
    }

    @Transactional(readOnly = true)
    public ActivityResponse activity(Long memberId) {
        Instant now = Instant.now();
        List<Reservation> mine = reservations.findByMemberIdOrderByStartAtDesc(memberId);
        List<Reservation> confirmed = mine.stream().filter(r -> r.getStatus() == ReservationStatus.CONFIRMED).toList();
        Map<String, Long> perFacility = confirmed.stream().collect(Collectors.groupingBy(r -> r.getFacility().getName(), Collectors.counting()));
        Map.Entry<String, Long> favourite = perFacility.entrySet().stream()
                .max(Map.Entry.<String, Long>comparingByValue().thenComparing(Map.Entry.comparingByKey(Comparator.reverseOrder()))).orElse(null);
        return new ActivityResponse(confirmed.size(), confirmed.stream().filter(r -> r.getEndAt().isAfter(now)).count(),
                round(confirmed.stream().mapToDouble(AnalyticsService::hoursOf).sum()), confirmed.stream().mapToLong(Reservation::getAmountPaise).sum(),
                favourite == null ? null : favourite.getKey(), favourite == null ? 0 : favourite.getValue(),
                mine.stream().filter(r -> r.getStatus() == ReservationStatus.CANCELLED).count());
    }

    private static double hoursOf(Reservation r) {
        return Duration.between(r.getStartAt(), r.getEndAt()).toMinutes() / 60.0;
    }

    private static double round(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
