package com.venuehub.config.seed;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.venuehub.config.BookingProperties;
import com.venuehub.entity.AppUser;
import com.venuehub.entity.BookingPurpose;
import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilitySlot;
import com.venuehub.entity.FacilityType;
import com.venuehub.entity.Reservation;
import com.venuehub.entity.Review;
import com.venuehub.entity.Role;
import com.venuehub.entity.UsageType;
import com.venuehub.repository.AppUserRepository;
import com.venuehub.repository.BookingPurposeRepository;
import com.venuehub.repository.FacilityRepository;
import com.venuehub.repository.FacilitySlotRepository;
import com.venuehub.repository.ReservationRepository;
import com.venuehub.repository.ReviewRepository;
import com.venuehub.service.SlotGenerator;

/**
 * Two months of believable activity, so the administrator's dashboard and the facility reviews have something to show:
 * ten more demo members, and a few hundred bookings by them across every facility, from 60 days ago to a week ahead.
 *
 * The bookings OBEY the booking limits (week, month, year; each member stays a little below them), exactly as the app
 * would have enforced, so no member shows "12 of 8". The mix is made to look real: courts are busy in the evenings and at weekends, halls mostly at weekends, rooms in
 * office hours; about one in eight past bookings was cancelled; and members who "used" a place sometimes reviewed it
 * (so the right to review is genuine: the booking has ended). A fixed random seed makes every start-up produce the
 * SAME history, so the numbers in a demo do not change between runs.
 *
 * Made once (skipped if the first of these members exists) and only when app.seed.history is true. The automated checks
 * switch it off, so their counts stay predictable. Passwords are the documented demo password; the addresses are made up.
 */
@Component
class HistorySeed {

    private record Person(String name, String email, String phone, String area, String pin) {}

    private static final List<Person> PEOPLE = List.of(
            new Person("Rahul Bhat", "rahul.bhat@venuehub.com", "9876520001", "12 Lake View Road", "560008"),
            new Person("Harsh", "harsh@venuehub.com", "9876520002", "4 Temple Street", "560011"),
            new Person("Tarun Singh Yadav", "tarun.yadav@venuehub.com", "9876520003", "88 Green Park", "560034"),
            new Person("Abhinandan Rai", "abhinandan.rai@venuehub.com", "9876520004", "7 Palm Avenue", "560037"),
            new Person("Anurag Bharadwaj", "anurag.bharadwaj@venuehub.com", "9876520005", "23 Hill Crescent", "560043"),
            new Person("Ambashish Kumar Sharma", "ambashish.sharma@venuehub.com", "9876520006", "5 Market Lane", "560066"),
            new Person("Hardik Gupta", "hardik.gupta@venuehub.com", "9876520007", "61 Orchard Road", "560076"),
            new Person("Mohit Yadav", "mohit.yadav@venuehub.com", "9876520008", "9 River Side", "560095"),
            new Person("Aryan Gupta", "aryan.gupta@venuehub.com", "9876520009", "34 Station Road", "560102"),
            new Person("Hashit Gupta", "hashit.gupta@venuehub.com", "9876520010", "17 Garden Row", "560103"));

    private static final String[] COURT_NOTES = {"Evening game with friends", "Practice session", "League match", "Weekend game", "Coaching drill"};
    private static final String[] HALL_NOTES = {"Family function", "Dance rehearsal", "Workshop", "Birthday party", "Community meet-up"};
    private static final String[] ROOM_NOTES = {"Team stand-up", "Client call", "Project review", "Interview round", "Study group"};
    private static final String[] GOOD = {"Great place, easy to book.", "Clean and well kept. Will come again.", "Exactly as in the photos.", "Smooth booking and a good space.", "Very good for the price."};
    private static final String[] OKAY = {"Decent, but a bit crowded.", "Good space, could be cleaner.", "Fine for the price.", "Nice, though the slot ended too soon."};

    private final AppUserRepository users;
    private final FacilityRepository facilities;
    private final FacilitySlotRepository slots;
    private final ReservationRepository reservations;
    private final BookingPurposeRepository purposes;
    private final ReviewRepository reviews;
    private final SlotGenerator generator;
    private final BookingProperties rules;
    private final PasswordEncoder encoder;
    private final boolean enabled;

    HistorySeed(AppUserRepository users, FacilityRepository facilities, FacilitySlotRepository slots, ReservationRepository reservations,
                BookingPurposeRepository purposes, ReviewRepository reviews, SlotGenerator generator, BookingProperties rules,
                PasswordEncoder encoder, @Value("${app.seed.history:true}") boolean enabled) {
        this.users = users;
        this.facilities = facilities;
        this.slots = slots;
        this.reservations = reservations;
        this.purposes = purposes;
        this.reviews = reviews;
        this.generator = generator;
        this.rules = rules;
        this.encoder = encoder;
        this.enabled = enabled;
    }

    @Transactional
    void run() {
        if (!enabled || users.existsByEmailIgnoreCase(PEOPLE.get(0).email())) return;
        List<AppUser> members = new ArrayList<>();
        for (Person p : PEOPLE) {
            AppUser u = new AppUser(p.name(), p.email(), encoder.encode(UserSeed.DEMO_PASSWORD), Role.MEMBER, p.phone(), p.area(), "Bengaluru", p.pin());
            u.finishOnboarding(Set.of(UsageType.SPORTS_FITNESS));
            members.add(users.save(u));
        }
        List<Facility> all = facilities.findByActiveTrueOrderByName();
        if (all.isEmpty()) return;
        LocalDate today = LocalDate.now(rules.zone());
        for (Facility f : all) for (int d = 60; d >= 1; d--) generator.generate(f, today.minusDays(d)); // the past needs slots to book
        List<BookingPurpose> allPurposes = purposes.findAllByOrderByName();

        Random random = new Random(2027);
        Map<String, Integer> counters = new HashMap<>();
        Map<Long, Integer> slack = new HashMap<>(); // how far below the limit each member stays, so not everyone is at 8 of 8
        members.forEach(m -> slack.put(m.getId(), random.nextInt(4)));
        Set<Long> taken = new HashSet<>();
        Set<String> reviewed = new HashSet<>();
        int target = 200;
        for (int attempt = 0; attempt < target * 3 && reservations.count() < target + 10; attempt++) {
            int daysAgo = 60 - random.nextInt(68); // from 60 days ago to 7 days ahead
            LocalDate day = today.minusDays(daysAgo);
            Facility facility = pickFacility(all, day, random);
            int hour = pickHour(facility.getType(), day, random);
            LocalTime open = facility.getOpeningTime();
            if (hour < open.getHour() || hour >= facility.getClosingTime().getHour()) continue;
            int max = Math.min(facility.getType() == FacilityType.HALL ? 4 : 2, facility.getMaxHours());
            int hours = 1 + random.nextInt(max);
            List<FacilitySlot> run = findRun(facility, day, hour, hours, taken);
            if (run == null) continue;
            boolean past = run.get(run.size() - 1).getEndAt().isBefore(Instant.now());
            boolean cancelled = past && random.nextInt(8) == 0; // about one in eight past bookings was cancelled
            AppUser member = cancelled ? members.get(random.nextInt(members.size())) : pickMemberWithinLimits(members, run.get(0).getStartAt(), counters, slack, random);
            if (member == null) continue; // everybody is at their limit that month: skip, like the app would refuse
            if (!cancelled) countBooking(member, run.get(0).getStartAt(), counters);
            BookingPurpose purpose = pickPurpose(allPurposes, facility, hours, random);
            Reservation r = new Reservation(facility, member, run, 2 + random.nextInt(Math.max(1, Math.min(facility.getCapacity(), 10)) - 1), note(facility, random),
                    purpose, facility.getPricePerHourPaise() * hours, null);
            run.forEach(s -> taken.add(s.getId()));
            if (cancelled) r.cancel();
            reservations.save(r);
            if (past && r.getStatus() == com.venuehub.entity.ReservationStatus.CONFIRMED && random.nextInt(5) == 0
                    && reviewed.add(member.getId() + ":" + facility.getId())) {
                int stars = random.nextInt(10) < 7 ? 5 - random.nextInt(2) : 3 + random.nextInt(2); // mostly 4 and 5
                reviews.save(new Review(facility, member, stars, (stars >= 4 ? GOOD : OKAY)[random.nextInt(stars >= 4 ? GOOD.length : OKAY.length)]));
            }
        }
    }

    // Courts and halls are favoured at weekends; every facility is picked at random but the popular (cheaper, smaller) ones more often.
    private Facility pickFacility(List<Facility> all, LocalDate day, Random random) {
        boolean weekend = day.getDayOfWeek().getValue() >= 6;
        for (int tries = 0; tries < 6; tries++) {
            Facility f = all.get(random.nextInt(all.size()));
            FacilityType t = f.getType();
            int want = t == FacilityType.COURT ? 5 : t == FacilityType.HALL ? (weekend ? 5 : 2) : (weekend ? 1 : 4);
            if (random.nextInt(6) < want) return f;
        }
        return all.get(random.nextInt(all.size()));
    }

    private int pickHour(FacilityType type, LocalDate day, Random random) {
        boolean weekend = day.getDayOfWeek().getValue() >= 6;
        return switch (type) {
            case COURT -> weekend ? 7 + random.nextInt(13) : 17 + random.nextInt(5);   // evenings on weekdays
            case HALL -> weekend ? 10 + random.nextInt(10) : 16 + random.nextInt(4);
            case ROOM -> 9 + random.nextInt(8);                                          // office hours
        };
    }

    private List<FacilitySlot> findRun(Facility f, LocalDate day, int hour, int hours, Set<Long> taken) {
        List<FacilitySlot> run = new ArrayList<>();
        Instant start = day.atTime(hour, 0).atZone(rules.zone()).toInstant();
        for (int i = 0; i < hours; i++) {
            FacilitySlot s = slots.findByFacilityIdAndStartAt(f.getId(), start.plus(Duration.ofMinutes((long) i * rules.slotMinutes()))).orElse(null);
            if (s == null || taken.contains(s.getId()) || reservations.countHolds(s.getId(), null) > 0) return null;
            run.add(s);
        }
        return run;
    }

    private BookingPurpose pickPurpose(List<BookingPurpose> all, Facility f, int hours, Random random) {
        List<BookingPurpose> fit = all.stream().filter(p -> p.isActive() && p.appliesTo(f) && p.effectiveMaxHours(f) >= hours).toList();
        return fit.isEmpty() ? null : fit.get(random.nextInt(fit.size()));
    }

    private String note(Facility f, Random random) {
        String[] pool = f.getType() == FacilityType.COURT ? COURT_NOTES : f.getType() == FacilityType.HALL ? HALL_NOTES : ROOM_NOTES;
        return pool[random.nextInt(pool.length)];
    }

    // ---- the booking limits: the seeded bookings obey them exactly as the app does (calendar week, month and year of the slot)

    private AppUser pickMemberWithinLimits(List<AppUser> members, Instant slotStart, Map<String, Integer> counters, Map<Long, Integer> slack, Random random) {
        for (int tries = 0; tries < members.size(); tries++) {
            AppUser m = members.get(random.nextInt(members.size()));
            if (withinLimits(m, slotStart, counters, slack.get(m.getId()))) return m;
        }
        return null;
    }

    private boolean withinLimits(AppUser m, Instant slotStart, Map<String, Integer> counters, int slack) {
        LocalDate day = slotStart.atZone(rules.zone()).toLocalDate();
        return under(counters, m, "W" + day.with(java.time.DayOfWeek.MONDAY), rules.limitPerWeek(), slack)
                && under(counters, m, "M" + day.getYear() + "-" + day.getMonthValue(), rules.limitPerMonth(), slack)
                && under(counters, m, "Y" + day.getYear(), rules.limitPerYear(), 0);
    }

    private static boolean under(Map<String, Integer> counters, AppUser m, String period, int limit, int slack) {
        return limit <= 0 || counters.getOrDefault(m.getId() + period, 0) < Math.max(1, limit - slack);
    }

    private void countBooking(AppUser m, Instant slotStart, Map<String, Integer> counters) {
        LocalDate day = slotStart.atZone(rules.zone()).toLocalDate();
        for (String period : List.of("W" + day.with(java.time.DayOfWeek.MONDAY), "M" + day.getYear() + "-" + day.getMonthValue(), "Y" + day.getYear())) {
            counters.merge(m.getId() + period, 1, Integer::sum);
        }
    }
}

