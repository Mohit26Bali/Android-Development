package com.venuehub.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import com.venuehub.config.BookingProperties;
import com.venuehub.dto.response.ChatResponse.BookingCard;
import com.venuehub.dto.response.ChatResponse.FacilityCard;
import com.venuehub.dto.response.FacilityResponse;
import com.venuehub.dto.response.RatingResponse;
import com.venuehub.dto.response.ReservationResponse;
import com.venuehub.dto.response.ReviewResponse;
import com.venuehub.dto.response.ReviewsResponse;
import com.venuehub.dto.response.SlotResponse;
import com.venuehub.entity.ReservationStatus;
import com.venuehub.payment.PaymentProperties;

import tools.jackson.databind.JsonNode;

/**
 * The tools the assistant may use. They are READ-ONLY: they only look things up and never change anything.
 *
 * Bookings are always looked up for the signed-in member (the id from the login token), never for an id the model makes up,
 * so one member can never see another member's bookings: asking for someone else's booking id looks like "no such booking".
 * Reviewers are already shown as first name and last initial; the tools pass on the stars and the text but not even that name.
 *
 * Linked to: ChatService (runs them), FacilityService, ReservationService, ReviewService (the same code the app's screens use,
 * so the assistant and the screens can never disagree).
 */
@Component
public class ChatTools {

    private static final int MAX_RESULTS = 8;
    private static final DateTimeFormatter WHEN = DateTimeFormatter.ofPattern("EEE d MMM yyyy, HH:mm", Locale.ENGLISH);
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm", Locale.ENGLISH);

    /** What a tool gives back: the facts for the model, and the cards the app will draw. */
    public record Result(Object facts, List<BookingCard> bookings, List<FacilityCard> facilities) {
        static Result of(Object facts) { return new Result(facts, List.of(), List.of()); }
    }

    private final FacilityService facilities;
    private final ReservationService reservations;
    private final ReviewService reviews;
    private final BookingProperties rules;
    private final PaymentProperties payments;

    public ChatTools(FacilityService facilities, ReservationService reservations, ReviewService reviews, BookingProperties rules, PaymentProperties payments) {
        this.facilities = facilities;
        this.reservations = reservations;
        this.reviews = reviews;
        this.rules = rules;
        this.payments = payments;
    }

    // ---------- what we tell the model about the tools

    public List<Map<String, Object>> definitions() {
        return List.of(
                tool("get_my_bookings", "List the signed-in member's bookings with their status. Use it for 'my next booking', 'what is coming up', 'did my payment go through'.",
                        Map.of("when", prop("string", "upcoming (default), past or all"),
                                "status", prop("string", "Optional: CONFIRMED, PENDING_PAYMENT (held, not yet paid), CANCELLED or EXPIRED"),
                                "limit", prop("integer", "How many to return, 1 to 8. Use 1 for 'my next booking'. Default 5")), List.of()),
                tool("get_booking_details", "Get one of the member's own bookings by its id: time, status, price, purpose, and until when it can be cancelled.",
                        Map.of("booking_id", prop("integer", "The booking id")), List.of("booking_id")),
                tool("search_facilities", "Find courts, halls and rooms. All filters are optional. Returns each with its average rating.",
                        Map.of("query", prop("string", "Words from the name, area or description"),
                                "type", prop("string", "COURT, HALL or ROOM"),
                                "max_price_per_hour", prop("number", "Highest price per hour in rupees"),
                                "min_capacity", prop("integer", "At least this many people"),
                                "min_rating", prop("number", "Only facilities rated at least this many stars (1 to 5)"),
                                "sort", prop("string", "rating (best rated first: use this for 'best rated' or 'top rated'), price_low (cheapest first), price_high, or name (default)"),
                                "limit", prop("integer", "How many to return, 1 to 8. Default 8")), List.of()),
                tool("get_facility_reviews", "Get the average rating and the written reviews of one facility, to summarise them.",
                        Map.of("facility", prop("string", "The facility's name (or id)")), List.of("facility")),
                tool("get_free_slots", "List the free start times of one facility on one day.",
                        Map.of("facility", prop("string", "The facility's name (or id)"), "date", prop("string", "The day as YYYY-MM-DD")), List.of("facility", "date")),
                tool("get_policies", "The booking rules: cancellation cutoff, booking limits, how far ahead one can book, payment hold time.",
                        Map.of(), List.of()));
    }

    private static Map<String, Object> prop(String type, String description) {
        return Map.of("type", type, "description", description);
    }

    private static Map<String, Object> tool(String name, String description, Map<String, Object> properties, List<String> required) {
        Map<String, Object> parameters = new LinkedHashMap<>();
        parameters.put("type", "object");
        parameters.put("properties", properties);
        parameters.put("required", required);
        return Map.of("type", "function", "function", Map.of("name", name, "description", description, "parameters", parameters));
    }

    // ---------- running them

    public Result run(String name, JsonNode args, Long memberId) {
        return switch (name) {
            case "get_my_bookings" -> myBookings(args, memberId);
            case "get_booking_details" -> bookingDetails(args, memberId);
            case "search_facilities" -> searchFacilities(args);
            case "get_facility_reviews" -> facilityReviews(args, memberId);
            case "get_free_slots" -> freeSlots(args, memberId);
            case "get_policies" -> policies();
            default -> Result.of(Map.of("error", "Unknown tool"));
        };
    }

    private Result myBookings(JsonNode args, Long memberId) {
        String when = text(args, "when", "upcoming").toLowerCase(Locale.ENGLISH);
        String status = text(args, "status", "").toUpperCase(Locale.ENGLISH);
        Instant now = Instant.now();
        List<ReservationResponse> all = reservations.mine(memberId).stream()
                .filter(r -> status.isEmpty() || r.status().name().equals(status))
                .filter(r -> switch (when) {
                    case "past" -> r.endAt().isBefore(now);
                    case "all" -> true;
                    default -> r.endAt().isAfter(now) && (r.status() == ReservationStatus.CONFIRMED || r.status() == ReservationStatus.PENDING_PAYMENT);
                })
                .sorted(when.equals("upcoming") || when.isEmpty() ? Comparator.comparing(ReservationResponse::startAt) : Comparator.comparing(ReservationResponse::startAt).reversed())
                .limit(Math.max(1, Math.min(MAX_RESULTS, args.path("limit").asInt(5)))).toList();
        List<Map<String, Object>> facts = new ArrayList<>();
        List<BookingCard> cards = new ArrayList<>();
        for (ReservationResponse r : all) {
            facts.add(bookingFacts(r));
            cards.add(new BookingCard(r.id(), r.facilityId(), r.facilityName(), r.startAt(), r.endAt(), r.status().name(), r.hours(), r.amountPaise()));
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("count", facts.size());
        out.put("bookings", facts);
        if (facts.isEmpty()) out.put("note", "The member has no " + (when.equals("all") ? "" : when + " ") + "bookings.");
        return new Result(out, cards, List.of());
    }

    private Result bookingDetails(JsonNode args, Long memberId) {
        try {
            ReservationResponse r = reservations.mineById(args.path("booking_id").asLong(), memberId);
            Map<String, Object> facts = bookingFacts(r);
            facts.put("purpose", r.purpose());
            facts.put("attendees", r.attendees());
            facts.put("note", r.note());
            if (r.cancelBy() != null) facts.put("can_be_cancelled_until", when(r.cancelBy()));
            return new Result(facts, List.of(new BookingCard(r.id(), r.facilityId(), r.facilityName(), r.startAt(), r.endAt(), r.status().name(), r.hours(), r.amountPaise())), List.of());
        } catch (ResponseStatusException e) {
            return Result.of(Map.of("error", "The member has no booking with that id."));
        }
    }

    private Map<String, Object> bookingFacts(ReservationResponse r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.id());
        m.put("facility", r.facilityName());
        m.put("when", when(r.startAt()) + " to " + TIME.format(r.endAt().atZone(rules.zone())));
        m.put("hours", r.hours());
        m.put("status", r.status().name());
        m.put("price_inr", r.amountPaise() / 100.0);
        if (r.status() == ReservationStatus.PENDING_PAYMENT && r.payBy() != null) m.put("must_pay_before", when(r.payBy()));
        return m;
    }

    private Result searchFacilities(JsonNode args) {
        String query = text(args, "query", "").toLowerCase(Locale.ENGLISH);
        String type = text(args, "type", "").toUpperCase(Locale.ENGLISH);
        double maxPrice = args.path("max_price_per_hour").asDouble(0);
        int minCapacity = args.path("min_capacity").asInt(0);
        List<String> words = List.of(query.split("\\s+")).stream().filter(w -> !w.isBlank()).toList();
        double minRating = args.path("min_rating").asDouble(0);
        String sort = text(args, "sort", "name").toLowerCase(Locale.ENGLISH);
        int limit = Math.max(1, Math.min(MAX_RESULTS, args.path("limit").asInt(MAX_RESULTS)));
        Map<Long, RatingResponse> ratings = ratingsById();
        Comparator<FacilityResponse> order = switch (sort) {
            case "rating" -> Comparator.comparingDouble((FacilityResponse f) -> ratings.containsKey(f.id()) ? ratings.get(f.id()).average() : 0).reversed()
                    .thenComparing(Comparator.comparingLong((FacilityResponse f) -> ratings.containsKey(f.id()) ? ratings.get(f.id()).count() : 0).reversed())
                    .thenComparing(FacilityResponse::name);
            case "price_low" -> Comparator.comparingLong(FacilityResponse::pricePerHourPaise).thenComparing(FacilityResponse::name);
            case "price_high" -> Comparator.comparingLong(FacilityResponse::pricePerHourPaise).reversed().thenComparing(FacilityResponse::name);
            default -> Comparator.comparing(FacilityResponse::name);
        };
        List<FacilityResponse> found = facilities.list().stream()
                .filter(f -> type.isEmpty() || f.type().name().equals(type))
                .filter(f -> maxPrice <= 0 || f.pricePerHourPaise() <= maxPrice * 100)
                .filter(f -> f.capacity() >= minCapacity)
                .filter(f -> minRating <= 0 || (ratings.containsKey(f.id()) && ratings.get(f.id()).average() >= minRating))
                .filter(f -> words.stream().allMatch(w -> (f.name() + " " + f.location() + " " + f.description()).toLowerCase(Locale.ENGLISH).contains(w)))
                .sorted(order).limit(limit).toList();
        List<Map<String, Object>> facts = new ArrayList<>();
        List<FacilityCard> cards = new ArrayList<>();
        for (FacilityResponse f : found) {
            RatingResponse rt = ratings.get(f.id());
            facts.add(facilityFacts(f, rt));
            cards.add(card(f, rt));
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("count", facts.size());
        out.put("facilities", facts);
        if (facts.isEmpty()) out.put("note", "Nothing matched.");
        return new Result(out, List.of(), cards);
    }

    private Result facilityReviews(JsonNode args, Long memberId) {
        Object resolved = resolve(args);
        if (!(resolved instanceof FacilityResponse f)) return Result.of(resolved);
        ReviewsResponse r = reviews.list(f.id(), memberId, true);
        List<Map<String, Object>> items = new ArrayList<>();
        for (ReviewResponse x : r.items().stream().limit(15).toList()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("rating", x.rating());
            m.put("comment", x.comment() == null ? "" : x.comment());
            m.put("date", x.createdAt().atZone(rules.zone()).toLocalDate().toString());
            items.add(m);
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("facility", f.name());
        out.put("average_rating", r.average());
        out.put("review_count", r.count());
        out.put("reviews", items);
        if (r.count() == 0) out.put("note", "This facility has no reviews yet.");
        RatingResponse rating = new RatingResponse(f.id(), r.average(), r.count());
        return new Result(out, List.of(), List.of(card(f, rating)));
    }

    private Result freeSlots(JsonNode args, Long memberId) {
        Object resolved = resolve(args);
        if (!(resolved instanceof FacilityResponse f)) return Result.of(resolved);
        LocalDate day;
        try {
            day = LocalDate.parse(text(args, "date", ""));
        } catch (DateTimeParseException e) {
            return Result.of(Map.of("error", "The date must be written as YYYY-MM-DD."));
        }
        LocalDate today = LocalDate.now(rules.zone());
        if (day.isBefore(today) || day.isAfter(today.plusDays(rules.slotDaysAhead() - 1L))) {
            return Result.of(Map.of("error", "Only days from today up to " + today.plusDays(rules.slotDaysAhead() - 1L) + " can be booked."));
        }
        List<SlotResponse> slots = facilities.availability(f.id(), day, null, memberId);
        List<String> times = slots.stream().map(s -> TIME.format(s.startAt().atZone(rules.zone()))).limit(24).toList();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("facility", f.name());
        out.put("date", day.toString());
        out.put("free_start_times", times);
        out.put("price_per_hour_inr", f.pricePerHourPaise() / 100.0);
        if (times.isEmpty()) out.put("note", "Nothing is free on that day.");
        return new Result(out, List.of(), List.of(card(f, ratingsById().get(f.id()))));
    }

    private Result policies() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("cancellation", "A confirmed booking can be cancelled or moved until " + rules.cancellationCutoffHours() + " hours before it starts. A paid booking is refunded in full. An unpaid held booking can be given up at any time.");
        out.put("slot_length_minutes", rules.slotMinutes());
        out.put("book_up_to_days_ahead", rules.slotDaysAhead());
        out.put("limit_per_week", rules.limitPerWeek() == 0 ? "no limit" : rules.limitPerWeek());
        out.put("limit_per_month", rules.limitPerMonth() == 0 ? "no limit" : rules.limitPerMonth());
        out.put("limit_per_year", rules.limitPerYear() == 0 ? "no limit" : rules.limitPerYear());
        if (payments.enabled()) out.put("payment", "A priced booking is held for " + payments.holdSeconds() / 60 + " minutes while the member pays; then it is released.");
        return Result.of(out);
    }

    // ---------- helpers

    private Object resolve(JsonNode args) {
        String ref = text(args, "facility", "").trim();
        if (ref.isEmpty()) return Map.of("error", "Which facility?");
        List<FacilityResponse> all = facilities.list();
        List<FacilityResponse> hits = ref.matches("\\d+")
                ? all.stream().filter(f -> f.id() == Long.parseLong(ref)).toList()
                : all.stream().filter(f -> f.name().equalsIgnoreCase(ref)).toList();
        if (hits.isEmpty() && !ref.matches("\\d+")) {
            hits = all.stream().filter(f -> f.name().toLowerCase(Locale.ENGLISH).contains(ref.toLowerCase(Locale.ENGLISH))).toList();
        }
        if (hits.isEmpty()) return Map.of("error", "No facility is called '" + ref + "'.");
        if (hits.size() > 1) return Map.of("error", "Several facilities match. Ask which one.", "matches", hits.stream().map(FacilityResponse::name).limit(6).toList());
        return hits.get(0);
    }

    private Map<Long, RatingResponse> ratingsById() {
        return reviews.ratings().stream().collect(Collectors.toMap(RatingResponse::facilityId, Function.identity()));
    }

    private Map<String, Object> facilityFacts(FacilityResponse f, RatingResponse rt) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("name", f.name());
        m.put("type", f.type().name());
        m.put("location", f.location());
        m.put("capacity", f.capacity());
        m.put("price_per_hour_inr", f.pricePerHourPaise() / 100.0);
        m.put("opens", f.openingTime());
        m.put("closes", f.closingTime());
        m.put("average_rating", rt == null ? 0 : rt.average());
        m.put("review_count", rt == null ? 0 : rt.count());
        return m;
    }

    private static FacilityCard card(FacilityResponse f, RatingResponse rt) {
        return new FacilityCard(f.id(), f.name(), f.type().name(), f.location(), f.pricePerHourPaise(),
                rt == null ? 0 : rt.average(), rt == null ? 0 : rt.count(), f.photoUrl());
    }

    private String when(Instant t) {
        return WHEN.format(ZonedDateTime.ofInstant(t, rules.zone()));
    }

    private static String text(JsonNode args, String key, String fallback) {
        JsonNode v = args == null ? null : args.get(key);
        return v == null || v.isNull() ? fallback : v.asString();
    }
}
