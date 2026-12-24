package com.eventhive;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import com.jayway.jsonpath.JsonPath;

import jakarta.persistence.EntityManager;

/** Every rule in the brief and in our own additions, through the real HTTP layer and MySQL. Each test is rolled back. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ApiTest {

    private static final String A = "participant";
    private static final String B = "participant2";

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager em;

    private final Map<String, String> tokens = new HashMap<>();
    private final Instant start = Instant.now().plus(Duration.ofDays(3));

    // who = "participant", "organiser", ... or null for nobody. The token is real, so the whole security chain is tested.
    private ResultActions send(String who, MockHttpServletRequestBuilder request, String body) throws Exception {
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(body);
        }
        if (who != null) {
            if (!tokens.containsKey(who)) {
                tokens.put(who, JsonPath.read(text(send(null, post("/api/auth/login"),
                        "{\"email\":\"%s@eventhive.test\",\"password\":\"Demo@1234\"}".formatted(who)).andExpect(status().isOk())), "$.token"));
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

    private static String event(String title, String category, Instant from, Instant to, Object capacity) {
        return "{\"title\":\"%s\",\"category\":\"%s\",\"venue\":\"Hall\",\"startTime\":\"%s\",\"endTime\":\"%s\",\"capacity\":%s}"
                .formatted(title, category, from, to, capacity);
    }

    private String event(int capacity) {
        return event("Test talk", "TECHNOLOGY", start, start.plusSeconds(3600), capacity);
    }

    private int create(int capacity) throws Exception {
        return JsonPath.read(text(send("organiser", post("/api/events"), event(capacity)).andExpect(status().isCreated())), "$.id");
    }

    private ResultActions register(String who, int event, String contact, String extra) throws Exception {
        return send(who, post("/api/events/" + event + "/register"),
                "{\"participantName\":\"Somebody\",\"contact\":\"%s\"%s}".formatted(contact, extra));
    }

    private int registered(String who, int event, String contact, String extra) throws Exception {
        return JsonPath.read(text(register(who, event, contact, extra).andExpect(status().isCreated())), "$.id");
    }

    private ResultActions cancel(String who, int registration) throws Exception {
        return send(who, patch("/api/registrations/" + registration + "/cancel"), null);
    }

    /** Somebody without a demo account. */
    private void signUp(String name) throws Exception {
        tokens.put(name, JsonPath.read(text(send(null, post("/api/auth/register"),
                "{\"name\":\"%s\",\"email\":\"%s@example.com\",\"password\":\"Secret123\"}".formatted(name, name)).andExpect(status().isCreated())), "$.token"));
    }

    private void letTimePass(int event) {
        em.flush();
        jdbc.update("update events set start_time = utc_timestamp() - interval 1 hour where id = ?", event);
        em.clear();
    }

    @Test
    void theBriefsJourney() throws Exception {
        int event = create(5);
        read(null, "/api/events/" + event).andExpect(jsonPath("$.seatsLeft").value(5)).andExpect(jsonPath("$.mine").value(nullValue()));
        int id = JsonPath.read(text(register(A, event, "tara@example.com", ",\"note\":\" Vegetarian \"").andExpect(status().isCreated())
                .andExpect(jsonPath("$.registrationReference").value(matchesPattern("EH-[A-Z2-9]{8}")))
                .andExpect(jsonPath("$.status").value("ACTIVE")).andExpect(jsonPath("$.note").value("Vegetarian"))
                .andExpect(jsonPath("$.event.seatsLeft").value(4)).andExpect(jsonPath("$.event.mine.status").value("ACTIVE"))), "$.id");
        read(A, "/api/registrations").andExpect(jsonPath("$[*].id", hasItem(id)));
        cancel(A, id).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED")).andExpect(jsonPath("$.event.seatsLeft").value(5));
        read(null, "/api/events/" + event).andExpect(jsonPath("$.seatsLeft").value(5));
        read(A, "/api/registrations").andExpect(jsonPath("$[?(@.id == " + id + ")].status").value("CANCELLED"));
    }

    @Test
    void listShowsOnlyOpenEventsAheadSoonestFirst() throws Exception {
        int later = JsonPath.read(text(send("organiser", post("/api/events"), event("Later", "SPORTS", start.plusSeconds(99_999), start.plusSeconds(199_999), 5))), "$.id");
        int sooner = create(5);
        int off = create(5);
        int started = create(5);
        send("organiser", patch("/api/events/" + off + "/cancel"), null).andExpect(status().isOk());
        letTimePass(started);
        read(null, "/api/events").andExpect(status().isOk()).andExpect(jsonPath("$[*].id", contains(sooner, later)));
        read(null, "/api/events?category=SPORTS").andExpect(jsonPath("$[*].id", contains(later)));
        read(null, "/api/events?search=late").andExpect(jsonPath("$[*].id", contains(later)));
        read(null, "/api/events?search=%25").andExpect(jsonPath("$", hasSize(0)));
        read(null, "/api/events?category=OPERA").andExpect(status().isBadRequest());
        read(null, "/api/events/" + off).andExpect(jsonPath("$.status").value("CANCELLED")).andExpect(jsonPath("$.registrationOpen").value(false));
    }

    @Test
    void fullEventIs409AndNobodyIsAdded() throws Exception {
        int event = create(1);
        registered(A, event, "a@example.com", "");
        register(B, event, "b@example.com", "").andExpect(status().isConflict()).andExpect(jsonPath("$.message", containsString("full")));
        read(null, "/api/events/" + event).andExpect(jsonPath("$.seatsTaken").value(1)).andExpect(jsonPath("$.seatsLeft").value(0));
    }

    @Test
    void duplicatesAre409ByAccountAndByContact() throws Exception {
        int event = create(9);
        int id = registered(A, event, "+91 98200 11111", "");
        register(A, event, "other@example.com", "").andExpect(status().isConflict());
        register(B, event, "9820011111", "").andExpect(status().isConflict());
        register(B, event, "098200-11111", "").andExpect(status().isConflict());
        cancel(A, id).andExpect(status().isOk());
        registered(A, event, "9820011111", ""); // only active ones count
    }

    @Test
    void emailsAreTheSamePersonInAnyCase() throws Exception {
        int event = create(9);
        registered(A, event, "Tara@Example.com", "");
        register(B, event, "tara@example.COM", "").andExpect(status().isConflict());
    }

    @Test
    void aRetryDoesNotRegisterTwice() throws Exception {
        int event = create(9);
        int id = registered(A, event, "a@example.com", ",\"clientKey\":\"k1\"");
        register(A, event, "a@example.com", ",\"clientKey\":\"k1\"").andExpect(status().isOk()).andExpect(jsonPath("$.id").value(id));
        read(null, "/api/events/" + event).andExpect(jsonPath("$.seatsTaken").value(1));
    }

    @Test
    void waitingListGivesTheSeatToTheFirst() throws Exception {
        signUp("third");
        int event = create(1);
        int first = registered(A, event, "a@example.com", ",\"waitlist\":true");
        register(B, event, "b@example.com", ",\"waitlist\":true").andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("WAITING")).andExpect(jsonPath("$.placeInLine").value(1));
        int third = JsonPath.read(text(register("third", event, "c@example.com", ",\"waitlist\":true").andExpect(jsonPath("$.placeInLine").value(2))), "$.id");
        read(null, "/api/events/" + event).andExpect(jsonPath("$.seatsTaken").value(1)).andExpect(jsonPath("$.waiting").value(2));
        register(B, event, "b@example.com", ",\"waitlist\":true").andExpect(status().isConflict());
        cancel(A, first).andExpect(status().isOk()).andExpect(jsonPath("$.event.seatsLeft").value(0));
        read(B, "/api/events/" + event).andExpect(jsonPath("$.mine.status").value("ACTIVE"));
        read("third", "/api/registrations").andExpect(jsonPath("$[0].status").value("WAITING")).andExpect(jsonPath("$[0].placeInLine").value(1));
        cancel("third", third).andExpect(status().isOk()); // leaving the line takes nobody's seat
        read(null, "/api/events/" + event).andExpect(jsonPath("$.seatsTaken").value(1)).andExpect(jsonPath("$.waiting").value(0));
    }

    @Test
    void moreSeatsGoToThoseWaitingButNeverFewerThanTaken() throws Exception {
        int event = create(1);
        registered(A, event, "a@example.com", "");
        registered(B, event, "b@example.com", ",\"waitlist\":true");
        send("organiser", put("/api/events/" + event), event(3)).andExpect(status().isOk())
                .andExpect(jsonPath("$.seatsTaken").value(2)).andExpect(jsonPath("$.waiting").value(0));
        send("organiser", put("/api/events/" + event), event(1)).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.capacity").exists());
        read(null, "/api/events/" + event).andExpect(jsonPath("$.capacity").value(3));
    }

    @Test
    void cancellingTwiceIs409AndFreesOneSeatOnly() throws Exception {
        int event = create(3);
        int id = registered(A, event, "a@example.com", "");
        registered(B, event, "b@example.com", "");
        cancel(A, id).andExpect(status().isOk());
        cancel(A, id).andExpect(status().isConflict());
        read(null, "/api/events/" + event).andExpect(jsonPath("$.seatsLeft").value(2));
    }

    @Test
    void registrationClosesAtTheStart() throws Exception {
        int event = create(3);
        int id = registered(A, event, "a@example.com", "");
        letTimePass(event);
        register(B, event, "b@example.com", "").andExpect(status().isConflict()).andExpect(jsonPath("$.message", containsString("started")));
        cancel(A, id).andExpect(status().isConflict());
        send("organiser", put("/api/events/" + event), event(9)).andExpect(status().isConflict());
        read(null, "/api/events/" + event).andExpect(jsonPath("$.registrationOpen").value(false));
    }

    @Test
    void calledOffEventTakesNobodyAndStaysVisibleToThoseRegistered() throws Exception {
        int event = create(3);
        registered(A, event, "a@example.com", "");
        send("organiser", patch("/api/events/" + event + "/cancel"), null).andExpect(status().isOk());
        send("organiser", patch("/api/events/" + event + "/cancel"), null).andExpect(status().isConflict());
        register(B, event, "b@example.com", "").andExpect(status().isConflict());
        read(A, "/api/registrations").andExpect(jsonPath("$[0].event.status").value("CANCELLED"));
    }

    @Test
    void aMovedEventIsMarked() throws Exception {
        int event = create(3);
        registered(A, event, "a@example.com", "");
        em.flush();
        send("organiser", put("/api/events/" + event), event("New title", "CULTURE", start, start.plusSeconds(60), 3)).andExpect(status().isOk());
        read(A, "/api/registrations").andExpect(jsonPath("$[0].eventMoved").value(false));
        send("organiser", put("/api/events/" + event), event("New title", "CULTURE", start.plusSeconds(600), start.plusSeconds(6000), 3));
        read(A, "/api/registrations").andExpect(jsonPath("$[0].eventMoved").value(true));
    }

    @Test
    void eventFieldsAreChecked() throws Exception {
        send("organiser", post("/api/events"), "{}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.title").exists()).andExpect(jsonPath("$.fieldErrors.category").exists()).andExpect(jsonPath("$.fieldErrors.venue").exists()).andExpect(jsonPath("$.fieldErrors.startTime").exists()).andExpect(jsonPath("$.fieldErrors.endTime").exists()).andExpect(jsonPath("$.fieldErrors.capacity").exists());
        for (int bad : new int[] {0, -1, 1001}) {
            send("organiser", post("/api/events"), event(bad)).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.capacity").exists());
        }
        send("organiser", post("/api/events"), event("X", "SPORTS", start, start, 5)).andExpect(jsonPath("$.fieldErrors.endTime").exists());
        send("organiser", post("/api/events"), event("X", "SPORTS", start, start.minusSeconds(1), 5)).andExpect(jsonPath("$.fieldErrors.endTime").exists());
        send("organiser", post("/api/events"), event("X", "SPORTS", Instant.now().minusSeconds(60), start, 5)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.startTime").exists());
    }

    @Test
    void registrationFieldsAreChecked() throws Exception {
        int event = create(3);
        send(A, post("/api/events/" + event + "/register"), "{}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.participantName").exists()).andExpect(jsonPath("$.fieldErrors.contact").exists());
        for (String bad : new String[] {"hello", "12345", "a@b", "@example.com"}) {
            register(A, event, bad, "").andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.contact").exists());
        }
        register(A, 999_999, "a@example.com", "").andExpect(status().isNotFound());
        read(null, "/api/events/999999").andExpect(status().isNotFound());
        read(null, "/api/events/abc").andExpect(status().isBadRequest());
    }

    @Test
    void registrationsArePrivate() throws Exception {
        int event = create(3);
        int id = registered(A, event, "a@example.com", "");
        read(null, "/api/registrations?contact=a@example.com").andExpect(status().isUnauthorized());
        read(B, "/api/registrations?contact=a@example.com").andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(0)));
        read(A, "/api/registrations?contact=A@example.com").andExpect(jsonPath("$", hasSize(1)));
        read(A, "/api/registrations?contact=other@example.com").andExpect(jsonPath("$", hasSize(0)));
        cancel(B, id).andExpect(status().isNotFound());
        cancel(null, id).andExpect(status().isUnauthorized());
        register(null, event, "x@example.com", "").andExpect(status().isUnauthorized());
        read(A, "/api/events/" + event + "/registrations").andExpect(status().isForbidden());
        read("organiser2", "/api/events/" + event + "/registrations").andExpect(status().isForbidden());
        read("organiser", "/api/events/" + event + "/registrations").andExpect(jsonPath("$[0].contact").value("a@example.com"));
    }

    @Test
    void onlyTheOrganiserRunsAnEvent() throws Exception {
        int event = create(3);
        send(null, post("/api/events"), event(3)).andExpect(status().isUnauthorized());
        send(A, post("/api/events"), event(3)).andExpect(status().isForbidden());
        send(A, put("/api/events/" + event), event(3)).andExpect(status().isForbidden());
        send("organiser2", put("/api/events/" + event), event(3)).andExpect(status().isForbidden());
        send("organiser2", patch("/api/events/" + event + "/cancel"), null).andExpect(status().isForbidden());
        read(A, "/api/events/hosting").andExpect(status().isForbidden());
        read("organiser", "/api/events/hosting").andExpect(jsonPath("$[*].id", contains(event)));
        read("organiser2", "/api/events/hosting").andExpect(jsonPath("$", hasSize(0)));
        register("organiser", event, "leela@example.com", "").andExpect(status().isConflict());
        registered("organiser2", event, "farhan@example.com", ""); // organisers can visit each other's events
    }

    @Test
    void newAccountsAreParticipants() throws Exception {
        send(null, post("/api/auth/register"), "{\"name\":\"X\",\"email\":\"x@example.com\",\"password\":\"Secret123\",\"role\":\"ORGANISER\"}")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.user.role").value("PARTICIPANT")).andExpect(jsonPath("$.user.passwordHash").doesNotExist());
        send(null, post("/api/auth/register"), "{\"name\":\"X\",\"email\":\"X@example.com\",\"password\":\"Secret123\"}").andExpect(status().isConflict());
        send(null, post("/api/auth/login"), "{\"email\":\"x@example.com\",\"password\":\"wrong\"}").andExpect(status().isUnauthorized());
        read(null, "/api/me").andExpect(status().isUnauthorized());
    }
}
