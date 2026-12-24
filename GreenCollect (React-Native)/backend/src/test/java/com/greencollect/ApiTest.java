package com.greencollect;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import com.greencollect.entity.PickupDay;
import com.greencollect.repository.AppUserRepository;
import com.greencollect.repository.PickupDayRepository;
import com.greencollect.repository.WasteCategoryRepository;
import com.jayway.jsonpath.JsonPath;

/** Every rule in the brief and in our own additions, through the real HTTP layer and MySQL. Each test is rolled back. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ApiTest {

    @Autowired MockMvc mvc;
    @Autowired WasteCategoryRepository categories;
    @Autowired AppUserRepository users;
    @Autowired PickupDayRepository days;

    private final LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
    private final Map<String, String> tokens = new HashMap<>();
    private long paper;
    private long plastic;
    private long ewaste;
    private long foam;

    @BeforeEach
    void ids() {
        paper = category("PAPER");
        plastic = category("PLASTIC");
        ewaste = category("EWASTE");
        foam = category("FOAM");
    }

    private long category(String code) {
        return categories.findAll().stream().filter(c -> c.getCode().equals(code)).findFirst().orElseThrow().getId();
    }

    // who = "resident", "collector", ... or null for a guest. The token is real, so the whole security chain is tested.
    private ResultActions send(String who, MockHttpServletRequestBuilder request, String body) throws Exception {
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(body);
        }
        if (who != null) {
            if (!tokens.containsKey(who)) {
                tokens.put(who, JsonPath.read(text(send(null, post("/api/auth/login"),
                        "{\"email\":\"%s@greencollect.test\",\"password\":\"Demo@1234\"}".formatted(who)).andExpect(status().isOk())), "$.token"));
            }
            request.header("Authorization", "Bearer " + tokens.get(who));
        }
        return mvc.perform(request);
    }

    private ResultActions read(String who, String url) throws Exception {
        return send(who, get(url), null);
    }

    private static String text(ResultActions r) throws Exception {
        return r.andReturn().getResponse().getContentAsString();
    }

    private String body(LocalDate date, String extra, long... materials) {
        String items = String.join(",", java.util.Arrays.stream(materials).mapToObj(m -> "{\"categoryId\":" + m + "}").toList());
        return "{\"address\":\" B-402, Lotus Court \",\"area\":\"Powai\",\"preferredDate\":\"%s\",\"estimatedQuantity\":5.5,\"quantityUnit\":\"KG\",\"items\":[%s]%s}"
                .formatted(date, items, extra);
    }

    private static final String GUEST = ",\"requesterName\":\"Leela\",\"contact\":\"+91 90000 00009\"";

    private String book(String who, LocalDate date, String extra, long... materials) throws Exception {
        return text(send(who, post("/api/collections"), body(date, (who == null ? GUEST : "") + extra, materials)).andExpect(status().isCreated()));
    }

    private static int id(String booked) {
        return JsonPath.read(booked, "$.request.id");
    }

    private ResultActions move(String who, int id, String status, String extra) throws Exception {
        return send(who, patch("/api/collections/" + id + "/status"), "{\"status\":\"" + status + "\"" + extra + "}");
    }

    private ResultActions weigh(String who, int id, String extra, Object... categoryThenKg) throws Exception {
        StringBuilder w = new StringBuilder();
        for (int i = 0; i < categoryThenKg.length; i += 2) {
            w.append(i == 0 ? "" : ",").append("{\"categoryId\":").append(categoryThenKg[i]).append(",\"kg\":").append(categoryThenKg[i + 1]).append("}");
        }
        return send(who, post("/api/collections/" + id + "/weigh-in"), "{\"weights\":[" + w + "]" + extra + "}");
    }

    private PickupDay pickupDay(int daysAhead, int capacity) {
        var manager = users.findByEmail("manager@greencollect.test").orElseThrow();
        return days.saveAndFlush(new PickupDay(manager.getSociety(), today.plusDays(daysAhead), users.findByEmail("collector@greencollect.test").orElseThrow(), capacity));
    }

    // ---------------------------------------------------------------- the brief

    @Test
    void listsOnlyActiveCategories() throws Exception {
        read(null, "/api/waste-categories").andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(6)))
                .andExpect(jsonPath("$[*].code", not(hasItem("FOAM")))).andExpect(jsonPath("$[0].handling").isNotEmpty());
    }

    @Test
    void theBriefsJourneyWorksForAGuestAndACollector() throws Exception {
        String booked = book(null, today.plusDays(2), ",\"status\":\"COLLECTED\",\"instructions\":\"Ring twice\"", paper, plastic);
        int id = id(booked);
        assertThat((String) JsonPath.read(booked, "$.reference")).matches("GC-[A-Z2-9]{8}");
        assertThat((String) JsonPath.read(booked, "$.request.status")).isEqualTo("REQUESTED"); // whatever the client sends
        read(null, "/api/collections/summary").andExpect(jsonPath("$.requested", is(1))).andExpect(jsonPath("$.collected", is(0)));
        move("collector", id, "SCHEDULED", ",\"note\":\" After 10 \"").andExpect(status().isOk())
                .andExpect(jsonPath("$.request.scheduledDate", is(today.plusDays(2).toString())))
                .andExpect(jsonPath("$.request.nextStatuses", contains("COLLECTED", "CANCELLED")));
        move("collector", id, "COLLECTED", "").andExpect(status().isOk()).andExpect(jsonPath("$.request.totalKg", nullValue()));
        read("collector", "/api/collections/" + id).andExpect(jsonPath("$.history[*].newStatus", contains("REQUESTED", "SCHEDULED", "COLLECTED")))
                .andExpect(jsonPath("$.history[1].note", is("After 10"))).andExpect(jsonPath("$.history[1].byRole", is("COLLECTOR")))
                .andExpect(jsonPath("$.history[0].oldStatus", nullValue()));
        read(null, "/api/collections/summary").andExpect(jsonPath("$.requested", is(0))).andExpect(jsonPath("$.collected", is(1)));
        read(null, "/api/collections?status=COLLECTED").andExpect(jsonPath("$", hasSize(1)));
        read(null, "/api/collections?status=REQUESTED").andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void validatesEveryField() throws Exception {
        send(null, post("/api/collections"), "{}").andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.*", hasSize(6)));
        LocalDate ok = today.plusDays(1);
        String good = body(ok, GUEST, paper);
        for (String[] bad : new String[][] {{good.replace("5.5", "0"), "estimatedQuantity"}, {good.replace("5.5", "-1"), "estimatedQuantity"},
                {good.replace("5.5", "1.234"), "estimatedQuantity"}, {good.replace("\"KG\"", "\"TONS\""), "quantityUnit"},
                {good.replace("\"KG\"", "1"), "quantityUnit"}, {body(today.minusDays(1), GUEST, paper), "preferredDate"},
                {body(today.plusDays(91), GUEST, paper), "preferredDate"}, {body(ok, GUEST), "items"}, {body(ok, GUEST, foam), "items"},
                {body(ok, GUEST, 99999), "items"}, {body(ok, GUEST, paper, paper), "items"}, {body(ok, "", paper), "requesterName"},
                {body(ok, ",\"requesterName\":\"A\"", paper), "contact"}, {good.replace("+91 90000 00009", "call me"), "contact"},
                {body(ok, GUEST + ",\"repeatEvery\":\"WEEKLY\"", paper), "repeatEvery"}, {good.replace(ok.toString(), "soon"), "preferredDate"}}) {
            send(null, post("/api/collections"), bad[0]).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors." + bad[1]).isNotEmpty());
        }
        send(null, post("/api/collections"), "not json").andExpect(status().isBadRequest());
        send(null, post("/api/collections"), body(today, GUEST, paper)).andExpect(status().isCreated()); // today is fine
        read(null, "/api/collections").andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void rejectsEveryOtherTransition() throws Exception {
        int id = id(book(null, today.plusDays(1), "", paper));
        move("collector", id, "COLLECTED", "").andExpect(status().isConflict());
        move("collector", id, "REQUESTED", "").andExpect(status().is4xxClientError());
        move("collector", id, "SCHEDULED", "").andExpect(status().isOk());
        for (String to : List.of("REQUESTED", "SCHEDULED")) {
            move("collector", id, to, "").andExpect(status().isConflict());
        }
        move("collector", id, "COLLECTED", "").andExpect(status().isOk());
        for (String to : List.of("REQUESTED", "SCHEDULED", "COLLECTED", "CANCELLED")) {
            move("collector", id, to, "").andExpect(status().isConflict());
        }
        move("collector", id, "DONE", "").andExpect(status().isBadRequest());
        send("collector", patch("/api/collections/" + id + "/status"), "{}").andExpect(status().isBadRequest());
        read("collector", "/api/collections/" + id).andExpect(jsonPath("$.history", hasSize(3)));
    }

    @Test
    void unknownIdsAre404AndBadIdsAre400() throws Exception {
        for (String url : List.of("/api/collections/99999", "/api/collections/by-reference/GC-NOPE", "/api/nothing")) {
            read(null, url).andExpect(status().isNotFound()).andExpect(jsonPath("$.message").isNotEmpty());
        }
        move("collector", 99999, "SCHEDULED", "").andExpect(status().isNotFound());
        weigh("collector", 99999, "", paper, 1).andExpect(status().isNotFound());
        read(null, "/api/collections/abc").andExpect(status().isBadRequest());
        read(null, "/api/collections?status=DONE").andExpect(status().isBadRequest()).andExpect(jsonPath("$.message", containsString("REQUESTED")));
    }

    // ---------------------------------------------------------------- privacy and roles

    @Test
    void addressesAreOnlyShownToThePeopleInvolved() throws Exception {
        pickupDay(3, 5);
        int id = id(book("resident", today.plusDays(3), "", paper));
        for (String who : new String[] {"resident", "collector", "manager"}) {
            read(who, "/api/collections/" + id).andExpect(jsonPath("$.request.details.address", is("B-402, Lotus Court")))
                    .andExpect(jsonPath("$.request.details.requesterName", is("Asha Nair")));
        }
        for (String who : new String[] {null, "collector2"}) {
            String seen = text(read(who, "/api/collections/" + id).andExpect(status().isOk()).andExpect(jsonPath("$.request.details", nullValue()))
                    .andExpect(jsonPath("$.request.nextStatuses", hasSize(0))));
            assertThat(seen).doesNotContain("B-402").doesNotContain("Asha").doesNotContain("9000000001").doesNotContain("GC-");
        }
        assertThat(text(read(null, "/api/collections"))).doesNotContain("B-402").doesNotContain("GC-");
        read("collector2", "/api/collections").andExpect(jsonPath("$", hasSize(0)));
        read("resident", "/api/collections").andExpect(jsonPath("$", hasSize(1)));
        read("collector2", "/api/collections/summary").andExpect(jsonPath("$.requested", is(0)));
        read("manager", "/api/collections/summary").andExpect(jsonPath("$.requested", is(1)));
    }

    @Test
    void aGuestFindsAndCancelsWithTheReferenceOnly() throws Exception {
        String booked = book(null, today.plusDays(1), "", paper);
        int id = id(booked);
        String reference = JsonPath.read(booked, "$.reference");
        read(null, "/api/collections/by-reference/" + reference.toLowerCase()).andExpect(jsonPath("$.request.details.contact").isNotEmpty())
                .andExpect(jsonPath("$.request.nextStatuses", contains("CANCELLED")));
        move(null, id, "CANCELLED", "").andExpect(status().isUnauthorized());
        move(null, id, "CANCELLED", ",\"reference\":\"GC-WRONG\"").andExpect(status().isUnauthorized());
        move(null, id, "SCHEDULED", ",\"reference\":\"" + reference + "\"").andExpect(status().isUnauthorized());
        move("resident", id, "CANCELLED", "").andExpect(status().isForbidden());
        move(null, id, "CANCELLED", ",\"reference\":\"" + reference + "\"").andExpect(status().isOk());
        move("collector", id, "SCHEDULED", "").andExpect(status().isConflict());
        // A booking of an account cannot be opened with its reference
        String mine = JsonPath.read(book("resident", today.plusDays(1), "", paper), "$.reference");
        read(null, "/api/collections/by-reference/" + mine).andExpect(status().isNotFound());
    }

    @Test
    void eachRoleMayOnlyDoItsOwnWork() throws Exception {
        int id = id(book("resident", today.plusDays(1), "", paper));
        move("resident", id, "SCHEDULED", "").andExpect(status().isForbidden());
        move("manager", id, "SCHEDULED", "").andExpect(status().isForbidden());
        move(null, id, "SCHEDULED", "").andExpect(status().isUnauthorized());
        move("collector", id, "SCHEDULED", "").andExpect(status().isOk());
        move("collector2", id, "COLLECTED", "").andExpect(status().isForbidden());
        weigh("collector2", id, "", paper, 1).andExpect(status().isForbidden());
        weigh("resident", id, "", paper, 1).andExpect(status().isForbidden());
        weigh(null, id, "", paper, 1).andExpect(status().isUnauthorized());
        send("collector", post("/api/collections"), body(today, "", paper)).andExpect(status().isForbidden());
        for (String url : List.of("/api/society/report", "/api/collectors")) {
            read(null, url).andExpect(status().isUnauthorized());
            read("resident", url).andExpect(status().isForbidden());
            read("collector", url).andExpect(status().isForbidden());
        }
        read("manager", "/api/collector/stops").andExpect(status().isForbidden());
        read(null, "/api/pickup-days").andExpect(status().isUnauthorized());
        send("resident", post("/api/pickup-days"), "{}").andExpect(status().isForbidden());
        move("resident", id, "CANCELLED", "").andExpect(status().isOk());
    }

    @Test
    void signUpAlwaysMakesAResident() throws Exception {
        int society = JsonPath.read(text(read(null, "/api/societies").andExpect(jsonPath("$", hasSize(3)))), "$[0].id");
        String body = "{\"name\":\"Tara\",\"email\":\" Tara@Example.com \",\"password\":\"Password1\",\"societyId\":%d,\"home\":\"A-1\",\"contact\":\"9000000010\",\"role\":\"MANAGER\"}".formatted(society);
        send(null, post("/api/auth/register"), body).andExpect(status().isCreated()).andExpect(jsonPath("$.user.role", is("RESIDENT")))
                .andExpect(jsonPath("$.user.email", is("tara@example.com"))).andExpect(jsonPath("$.user.society.id", is(society)))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
        send(null, post("/api/auth/register"), body).andExpect(status().isConflict());
        send(null, post("/api/auth/register"), "{}").andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.*", hasSize(6)));
        send(null, post("/api/auth/register"), body.replace("Tara@", "b@").replace(":" + society + ",", ":99999,")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.societyId").isNotEmpty());
        send(null, post("/api/auth/login"), "{\"email\":\"tara@example.com\",\"password\":\"nope\"}").andExpect(status().isUnauthorized());
        send(null, get("/api/me").header("Authorization", "Bearer made.up.token"), null).andExpect(status().isUnauthorized());
        read("manager", "/api/me").andExpect(jsonPath("$.society.name", containsString("Lotus")));
    }

    // ---------------------------------------------------------------- pickup days

    @Test
    void aFullDayTakesNobodyUntilSomebodyCancels() throws Exception {
        PickupDay day = pickupDay(4, 1);
        int first = id(book("resident", today.plusDays(4), "", paper));
        read("resident", "/api/pickup-days").andExpect(jsonPath("$[0].placesLeft", is(0))).andExpect(jsonPath("$[0].collectorName", is("Imran Shaikh")));
        send("resident", post("/api/collections"), body(today.plusDays(4), "", paper)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.message", containsString("full")));
        send("manager", delete("/api/pickup-days/" + day.getId()), null).andExpect(status().isConflict());
        move("resident", first, "CANCELLED", "").andExpect(status().isOk());
        read("resident", "/api/pickup-days").andExpect(jsonPath("$[0].placesLeft", is(1)));
        book("resident", today.plusDays(4), "", paper);
    }

    @Test
    void oneHomeGetsOnePlaceADay() throws Exception {
        pickupDay(4, 5);
        book("resident", today.plusDays(4), "", paper);
        send("resident", post("/api/collections"), body(today.plusDays(4), "", paper)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.message", containsString("already")));
        book("resident", today.plusDays(5), "", paper); // no pickup day: a collector chooses a date
    }

    @Test
    void theCollectorConfirmsAWholeDayAtOnce() throws Exception {
        PickupDay day = pickupDay(4, 5);
        int id = id(book("resident", today.plusDays(4), "", paper));
        send("collector2", post("/api/pickup-days/" + day.getId() + "/schedule"), null).andExpect(status().isNotFound());
        send("collector", post("/api/pickup-days/" + day.getId() + "/schedule"), null).andExpect(jsonPath("$.confirmed", is(1)));
        send("collector", post("/api/pickup-days/" + day.getId() + "/schedule"), null).andExpect(jsonPath("$.confirmed", is(0)));
        read("resident", "/api/collections/" + id).andExpect(jsonPath("$.request.status", is("SCHEDULED")));
        read("collector", "/api/collector/stops").andExpect(jsonPath("$", hasSize(0)));
        read("collector", "/api/collector/stops?date=" + today.plusDays(4)).andExpect(jsonPath("$[*].id", contains(id)));
    }

    @Test
    void theManagerPlansDays() throws Exception {
        int collector = JsonPath.read(text(read("manager", "/api/collectors").andExpect(jsonPath("$", hasSize(2)))), "$[0].id");
        String body = "{\"date\":\"%s\",\"collectorId\":%d,\"capacity\":10}".formatted(today.plusDays(6), collector);
        int id = JsonPath.read(text(send("manager", post("/api/pickup-days"), body).andExpect(status().isCreated())), "$.id");
        send("manager", post("/api/pickup-days"), body).andExpect(status().isConflict());
        send("manager", post("/api/pickup-days"), body.replace(today.plusDays(6).toString(), today.minusDays(1).toString())).andExpect(status().isBadRequest());
        long resident = users.findByEmail("resident@greencollect.test").orElseThrow().getId();
        send("manager", post("/api/pickup-days"), body.replace(":" + collector + ",", ":" + resident + ",").replace(today.plusDays(6).toString(), today.plusDays(7).toString()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.collectorId").isNotEmpty());
        send("manager", delete("/api/pickup-days/" + id), null).andExpect(status().isNoContent());
        send("manager", delete("/api/pickup-days/" + id), null).andExpect(status().isNotFound());
    }

    // ---------------------------------------------------------------- weighing, missed, repeating

    private int scheduled(String extra, long... materials) throws Exception {
        int id = id(book("resident", today, extra, materials));
        move("collector", id, "SCHEDULED", "").andExpect(status().isOk());
        return id;
    }

    @Test
    void weighingCollectsAndASecondSendChangesNothing() throws Exception {
        int id = id(book("resident", today, "", paper, plastic));
        weigh("collector", id, "", paper, 1).andExpect(status().isConflict()); // not scheduled yet
        move("collector", id, "SCHEDULED", "");
        weigh("collector", id, "", paper, 0, plastic, 0).andExpect(status().isBadRequest());
        weigh("collector", id, "", paper, 1, paper, 2).andExpect(status().isBadRequest());
        weigh("collector", id, "", paper, -1).andExpect(status().isBadRequest());
        weigh("collector", id, "", 99999, 1).andExpect(status().isBadRequest());
        send("collector", post("/api/collections/" + id + "/weigh-in"), "{\"weights\":[]}").andExpect(status().isBadRequest());
        // Plastic was not handed over, e-waste was added at the door
        String key = ",\"clientKey\":\"phone-weigh-1\",\"note\":\"Thanks\"";
        weigh("collector", id, key, paper, 4.25, plastic, 0, ewaste, 1.5).andExpect(status().isOk())
                .andExpect(jsonPath("$.request.status", is("COLLECTED"))).andExpect(jsonPath("$.request.totalKg", is(5.75)))
                .andExpect(jsonPath("$.request.items[*].weighedKg", contains(4.25, 0, 1.5)));
        weigh("collector", id, key, paper, 4.25, plastic, 0, ewaste, 1.5).andExpect(status().isOk()).andExpect(jsonPath("$.history", hasSize(3)));
        weigh("collector", id, ",\"clientKey\":\"phone-weigh-2\"", paper, 9).andExpect(status().isConflict());
        read("collector", "/api/collector/stops").andExpect(jsonPath("$[*].id", contains(id))); // done today
    }

    @Test
    void aMissedPickupStaysScheduledOnANewDate() throws Exception {
        int id = scheduled("", paper);
        String url = "/api/collections/" + id + "/missed";
        send("collector", post(url), "{\"newDate\":\"" + today + "\"}").andExpect(status().isBadRequest());
        send("collector2", post(url), "{\"newDate\":\"" + today.plusDays(1) + "\"}").andExpect(status().isForbidden());
        send("collector", post(url), "{\"newDate\":\"" + today.plusDays(1) + "\",\"note\":\"Gate was closed\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.request.status", is("SCHEDULED"))).andExpect(jsonPath("$.request.missedCount", is(1)))
                .andExpect(jsonPath("$.request.scheduledDate", is(today.plusDays(1).toString())))
                .andExpect(jsonPath("$.history[2].event", is("MISSED"))).andExpect(jsonPath("$.history[2].note", containsString("Gate was closed")));
        move("collector", id, "CANCELLED", "").andExpect(status().isOk());
        send("collector", post(url), "{\"newDate\":\"" + today.plusDays(2) + "\"}").andExpect(status().isConflict());
    }

    @Test
    void aRepeatingPickupBooksItsNextOne() throws Exception {
        pickupDay(7, 1);
        int id = scheduled(",\"repeatEvery\":\"WEEKLY\"", paper);
        weigh("collector", id, "", paper, 3, ewaste, 1).andExpect(status().isOk());
        read("resident", "/api/collections?status=REQUESTED").andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].preferredDate", is(today.plusWeeks(1).toString()))).andExpect(jsonPath("$[0].onPickupDay", is(true)))
                .andExpect(jsonPath("$[0].items[*].code", contains("PAPER"))).andExpect(jsonPath("$[0].totalKg", nullValue()));
    }

    @Test
    void aFullDayDoesNotUndoTheWeighIn() throws Exception {
        PickupDay day = pickupDay(7, 1);
        int id = scheduled(",\"repeatEvery\":\"WEEKLY\"", paper);
        book("resident", today.plusDays(7), "", plastic); // takes the last place
        weigh("collector", id, "", paper, 3).andExpect(status().isOk()).andExpect(jsonPath("$.request.status", is("COLLECTED")));
        read("resident", "/api/collections?status=REQUESTED").andExpect(jsonPath("$", hasSize(2))).andExpect(jsonPath("$[0].onPickupDay", is(false)));
        assertThat(day.getCapacity()).isEqualTo(1);
    }

    @Test
    void sameClientKeyStoresOneRequestAndBelongsToOnePerson() throws Exception {
        String key = ",\"clientKey\":\"phone-1-abcdef\"";
        String first = book("resident", today, key, paper);
        send("resident", post("/api/collections"), body(today, key, paper)).andExpect(status().isOk()).andExpect(jsonPath("$.request.id", is(id(first))));
        read("resident", "/api/collections").andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void someoneElsesClientKeyShowsNothing() throws Exception {
        String key = ",\"clientKey\":\"phone-1-abcdef\"";
        book("resident", today, key, paper);
        String answer = text(send(null, post("/api/collections"), body(today, GUEST + key, paper)).andExpect(status().isConflict()));
        assertThat(answer).doesNotContain("Asha").doesNotContain("GC-");
    }

    // ---------------------------------------------------------------- report

    @Test
    void theReportOnlyCountsWeighedKilos() throws Exception {
        weigh("collector", scheduled("", paper, plastic), "", paper, 4, plastic, 1.5).andExpect(status().isOk());
        weigh("collector", scheduled("", plastic), "", plastic, 6).andExpect(status().isOk());
        move("collector", scheduled("", paper), "COLLECTED", "").andExpect(status().isOk()); // never weighed
        int guest = id(book(null, today, "", paper)); // not this society
        move("collector", guest, "SCHEDULED", "");
        weigh("collector", guest, "", paper, 100).andExpect(status().isOk());
        read("manager", "/api/society/report").andExpect(status().isOk()).andExpect(jsonPath("$.totalKg", is(11.5)))
                .andExpect(jsonPath("$.materials[*].code", contains("PLASTIC", "PAPER"))).andExpect(jsonPath("$.materials[0].kg", is(7.5)))
                .andExpect(jsonPath("$.pickups", is(3))).andExpect(jsonPath("$.notWeighed", is(1))).andExpect(jsonPath("$.homesTakingPart", is(1)))
                .andExpect(jsonPath("$.recentMonths", hasSize(6))).andExpect(jsonPath("$.recentMonths[5].month", is(YearMonth.from(today).toString())));
        read("manager", "/api/society/report?month=" + YearMonth.from(today).minusMonths(1)).andExpect(jsonPath("$.totalKg", is(0))).andExpect(jsonPath("$.materials", hasSize(0)));
        read("manager", "/api/society/report?month=" + YearMonth.from(today).plusMonths(1)).andExpect(status().isBadRequest());
        read("manager", "/api/society/report?month=December").andExpect(status().isBadRequest());
    }
}
