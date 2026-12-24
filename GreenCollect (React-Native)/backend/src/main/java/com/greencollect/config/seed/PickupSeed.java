package com.greencollect.config.seed;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.greencollect.entity.AppUser;
import com.greencollect.entity.CollectionRequest;
import com.greencollect.entity.CollectionStatus;
import com.greencollect.entity.CollectionStatusHistory;
import com.greencollect.entity.HistoryEvent;
import com.greencollect.entity.PickupDay;
import com.greencollect.entity.Place;
import com.greencollect.entity.QuantityUnit;
import com.greencollect.entity.RepeatEvery;
import com.greencollect.entity.Role;
import com.greencollect.entity.Society;
import com.greencollect.entity.WasteCategory;
import com.greencollect.repository.AppUserRepository;
import com.greencollect.repository.CollectionRequestRepository;
import com.greencollect.repository.HistoryRepository;
import com.greencollect.repository.PickupDayRepository;
import com.greencollect.repository.SocietyRepository;
import com.greencollect.repository.WasteCategoryRepository;

/** Pickup days for the next weeks, five months of weighed pickups, and a few requests in every status. */
@Component
public class PickupSeed {

    private static final long DAY = 86_400;
    // Kilos of paper, cardboard, plastic, metal, glass and e-waste; 0 = none
    private static final double[][] LOADS = {{6.4, 3.2, 1.8, 0, 0, 0}, {0, 5.5, 2.4, 0.9, 0, 0}, {8.2, 0, 1.1, 0, 3.6, 0},
            {3.7, 4.1, 0, 0, 0, 2.3}, {5.0, 2.6, 2.2, 1.4, 0, 0}, {0, 7.3, 1.6, 0, 2.8, 0}};
    private static final String[] NAMES = {"Ravi Menon", "Farah Khan", "Neha Joshi", "Dev Patil", "Maria Dsouza", "Arjun Rao"};
    private static final String[] HOMES = {"A-101", "A-304", "B-205", "C-110", "C-502", "D-407"};

    private final SocietyRepository societies;
    private final AppUserRepository users;
    private final WasteCategoryRepository categories;
    private final PickupDayRepository days;
    private final CollectionRequestRepository requests;
    private final HistoryRepository history;
    private final Clock clock;
    private final boolean enabled;

    private Map<String, WasteCategory> materials;
    private AppUser imran;
    private int number;

    public PickupSeed(SocietyRepository societies, AppUserRepository users, WasteCategoryRepository categories,
                      PickupDayRepository days, CollectionRequestRepository requests, HistoryRepository history, Clock clock,
                      @Value("${app.seed.sample-requests}") boolean enabled) {
        this.societies = societies;
        this.users = users;
        this.categories = categories;
        this.days = days;
        this.requests = requests;
        this.history = history;
        this.clock = clock;
        this.enabled = enabled;
    }

    void run() {
        AppUser asha = users.findByEmail("resident@greencollect.test").orElse(null);
        if (!enabled || asha == null) {
            return;
        }
        imran = users.findByEmail("collector@greencollect.test").orElseThrow();
        AppUser sunita = users.findByEmail("collector2@greencollect.test").orElseThrow();
        materials = categories.findAll().stream().collect(Collectors.toMap(WasteCategory::getCode, Function.identity()));
        Society lotus = asha.getSociety();
        LocalDate today = LocalDate.now(clock);
        Instant now = clock.instant();

        LocalDate saturday = today.with(TemporalAdjusters.next(DayOfWeek.SATURDAY));
        // The first one is full, to show what that looks like
        PickupDay first = days.save(new PickupDay(lotus, saturday, imran, 4));
        for (int week = 1; week <= 5; week++) {
            days.save(new PickupDay(lotus, saturday.plusWeeks(week), imran, 12));
        }
        for (Society other : societies.findAll()) {
            for (int week = 0; week < 6 && !other.getId().equals(lotus.getId()); week++) {
                days.save(new PickupDay(other, today.with(TemporalAdjusters.next(DayOfWeek.WEDNESDAY)).plusWeeks(week), sunita, 10));
            }
        }

        for (int back = 5; back >= 0; back--) {
            pastMonth(lotus, YearMonth.from(today).minusMonths(back), today, 5 - back);
        }
        CollectionRequest mine = request(asha, lotus, "Asha Nair", "B-402", today.minusDays(9), now.minusSeconds(12 * DAY), "PAPER", "PLASTIC", "METAL");
        collected(mine, now.minusSeconds(9 * DAY), 7.2, 1.9, 0.6);
        CollectionRequest next = request(asha, lotus, "Asha Nair", "B-402", today, now.minusSeconds(2 * DAY), "PAPER", "CARDBOARD", "EWASTE");
        scheduled(next, today, null, now.minusSeconds(DAY));
        for (int i = 0; i < 4; i++) {
            request(null, lotus, NAMES[i], HOMES[i], saturday, now.minusSeconds((i + 3) * 3600L), "CARDBOARD", "PLASTIC").takePlace(first);
        }

        // The rest of today's round, in three parts of the city
        Society harbour = societies.findAll().stream().filter(x -> x.getArea().equals("Chembur")).findFirst().orElseThrow();
        CollectionRequest guest = request(null, null, "Leena Rao", "3 Garden Road", today, now.minusSeconds(3 * DAY), "PAPER", "EWASTE");
        guest.setPlace(new Place(19.0860, 72.9080));
        for (CollectionRequest r : List.of(guest,
                request(null, lotus, NAMES[4], HOMES[4], today, now.minusSeconds(3 * DAY), "GLASS", "CARDBOARD"),
                request(null, harbour, NAMES[5], HOMES[5], today, now.minusSeconds(3 * DAY), "PAPER", "CARDBOARD"))) {
            scheduled(r, today, null, now.minusSeconds(2 * DAY));
        }

        // Guests, waiting for any collector
        request(null, null, "Leela Bose", "12 Hill Street, near the bakery", today.plusDays(2), now.minusSeconds(5 * 3600), "METAL", "EWASTE");
        CollectionRequest gone = request(null, null, "Omar Sheikh", "4 Market Lane", today.plusDays(1), now.minusSeconds(30 * 3600), "PAPER");
        gone.cancel();
        moved(gone, CollectionStatus.REQUESTED, null, "Gave it to a neighbour", now.minusSeconds(20 * 3600));
    }

    private void pastMonth(Society society, YearMonth month, LocalDate today, int turn) {
        for (int i = 0; i < 3 + turn % 3; i++) {
            LocalDate date = month.atDay(3 + i * 6);
            if (!date.isBefore(today)) {
                return;
            }
            double[] load = LOADS[(turn + i) % LOADS.length];
            List<String> codes = List.of("PAPER", "CARDBOARD", "PLASTIC", "METAL", "GLASS", "EWASTE");
            int[] used = java.util.stream.IntStream.range(0, load.length).filter(k -> load[k] > 0).toArray();
            Instant at = date.atTime(10, 15).atZone(clock.getZone()).toInstant();
            CollectionRequest r = request(null, society, NAMES[i], HOMES[i], date, at.minusSeconds(4 * DAY),
                    java.util.Arrays.stream(used).mapToObj(codes::get).toArray(String[]::new));
            // One pickup a month was forgotten on the scale, so the report has something honest to say
            collected(r, at, i == 2 ? new double[0] : java.util.Arrays.stream(used).mapToDouble(k -> load[k]).toArray());
        }
    }

    private CollectionRequest request(AppUser who, Society society, String name, String home, LocalDate date, Instant at, String... codes) {
        String address = society == null ? home : home + ", " + society.getName();
        CollectionRequest r = new CollectionRequest("GC-SAMPLE%02d".formatted(++number), who, society, name, "9000001000", address,
                society == null ? "Bandra West" : society.getArea(), null, date, BigDecimal.valueOf(codes.length * 3L), QuantityUnit.KG,
                RepeatEvery.NONE, null, at);
        r.setPlace(society == null ? null : society.getPlace());
        for (String code : codes) {
            r.addItem(materials.get(code), BigDecimal.valueOf(3), null);
        }
        requests.save(r);
        history.save(new CollectionStatusHistory(r, HistoryEvent.CREATED, null, who == null ? null : Role.RESIDENT, null, at));
        return r;
    }

    private void scheduled(CollectionRequest r, LocalDate date, PickupDay day, Instant at) {
        r.schedule(date, day, imran);
        moved(r, CollectionStatus.REQUESTED, Role.COLLECTOR, null, at);
    }

    private void collected(CollectionRequest r, Instant at, double... kilos) {
        scheduled(r, r.getPreferredDate(), null, at.minusSeconds(2 * DAY));
        for (int i = 0; i < kilos.length; i++) {
            r.weigh(r.getItems().get(i).getCategory(), BigDecimal.valueOf(kilos[i]));
        }
        r.collect(at);
        moved(r, CollectionStatus.SCHEDULED, Role.COLLECTOR, null, at);
    }

    private void moved(CollectionRequest r, CollectionStatus from, Role by, String note, Instant at) {
        history.save(new CollectionStatusHistory(r, HistoryEvent.MOVED, from, by, note, at));
    }
}
