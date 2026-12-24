package com.transittrack;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

import com.jayway.jsonpath.JsonPath;
import com.transittrack.repository.BusRouteRepository;
import com.transittrack.repository.BusStopRepository;

/** Every rule in the brief, through the real HTTP layer and MySQL. Each test is rolled back. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ApiTest {

    @Autowired MockMvc mvc;
    @Autowired BusRouteRepository routes;
    @Autowired BusStopRepository stops;

    private long s1;
    private long s3;
    private long x1;
    private long siddhivinayak;
    private long bkc;
    private long dadar;
    private long hajiAli;

    @BeforeEach
    void ids() {
        s1 = route("S1");
        s3 = route("S3");
        x1 = route("X1");
        siddhivinayak = stop("Siddhivinayak Temple");
        bkc = stop("Bandra Kurla Complex");
        dadar = stop("Dadar TT");
        hajiAli = stop("Haji Ali");
    }

    private long route(String number) {
        return routes.findAll().stream().filter(r -> r.getRouteNumber().equals(number)).findFirst().orElseThrow().getId();
    }

    private long stop(String name) {
        return stops.findAll().stream().filter(s -> s.getName().equals(name)).findFirst().orElseThrow().getId();
    }

    private ResultActions send(String body) throws Exception {
        return mvc.perform(post("/api/reports").contentType(MediaType.APPLICATION_JSON).content(body));
    }

    /** A signed-in demo user. The token is real, so the whole security chain is tested. */
    private RequestPostProcessor as(String who) throws Exception {
        String json = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s@transittrack.test\",\"password\":\"Demo@1234\"}".formatted(who)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String token = JsonPath.read(json, "$.token");
        return request -> {
            request.addHeader("Authorization", "Bearer " + token);
            return request;
        };
    }

    private static String body(long route, long stop, String type, String extra) {
        return "{\"routeId\":%d,\"stopId\":%d,\"issueType\":\"%s\",\"description\":\"  Waited a long time \"%s}"
                .formatted(route, stop, type, extra);
    }

    private int created(String body) throws Exception {
        String json = send(body).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.report.id");
    }

    private ResultActions move(int id, String json) throws Exception {
        return mvc.perform(patch("/api/reports/" + id + "/status").with(as("operator")).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void listsOnlyActiveRoutes() throws Exception {
        mvc.perform(get("/api/routes")).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].routeNumber", contains("N1", "S1", "S2", "S3", "S4")))
                .andExpect(jsonPath("$[1].stopCount", is(7)));
    }

    @ParameterizedTest
    @CsvSource({"s1,1", "SIDDHI,2", "bandra kurla,2", "%,0", "_,0", "nowhere,0"})
    void searchesNumbersPlacesAndStops(String q, int hits) throws Exception {
        mvc.perform(get("/api/routes").param("q", q)).andExpect(jsonPath("$", hasSize(hits)));
    }

    @Test
    void returnsStopsInOrderWithPlannedTimes() throws Exception {
        mvc.perform(get("/api/routes/{id}/stops", s3)).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].sequenceNumber", contains(1, 2, 3, 4, 5, 6)))
                .andExpect(jsonPath("$[0].name", is("Dadar TT")))
                .andExpect(jsonPath("$[*].plannedTime", everyItem(not(nullValue()))));
    }

    @Test
    void routeDetailsListItsDepartures() throws Exception {
        mvc.perform(get("/api/routes/{id}", route("N1")))
                .andExpect(jsonPath("$.departures", contains("20:00", "20:40", "21:20", "22:00", "22:40", "23:20")));
    }

    @Test
    void unknownIdsAre404AndBadIdsAre400() throws Exception {
        for (String url : new String[] {"/api/routes/99999", "/api/routes/99999/stops", "/api/routes/99999/live",
                "/api/reports/99999", "/api/reports?routeId=99999", "/api/stops/99999/arrivals", "/api/nothing"}) {
            mvc.perform(get(url)).andExpect(status().isNotFound()).andExpect(jsonPath("$.message").isNotEmpty());
        }
        move(99999, "{\"status\":\"IN_REVIEW\"}").andExpect(status().isNotFound());
        send(body(99999, siddhivinayak, "DELAY", "")).andExpect(status().isNotFound());
        send(body(s1, 99999, "DELAY", "")).andExpect(status().isNotFound());
        mvc.perform(get("/api/routes/abc")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/reports?status=DONE")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("OPEN, IN_REVIEW, RESOLVED")));
    }

    @Test
    void newReportIsAlwaysOpenAndIsListed() throws Exception {
        int id = created(body(s1, siddhivinayak, "OVERCROWDING", ",\"status\":\"RESOLVED\""));
        mvc.perform(get("/api/reports").param("routeId", "" + s1)).andExpect(jsonPath("$[0].id", is(id)))
                .andExpect(jsonPath("$[0].status", is("OPEN")))
                .andExpect(jsonPath("$[0].description", is("Waited a long time")))
                .andExpect(jsonPath("$[0].current", is(true)));
        mvc.perform(get("/api/reports").param("status", "RESOLVED")).andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(get("/api/reports").param("routeId", "" + s3)).andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(get("/api/routes/{id}", s1)).andExpect(jsonPath("$.currentAlerts", is(1)));
    }

    @Test
    void stopMustBelongToTheRoute() throws Exception {
        send(body(s1, bkc, "DELAY", "")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.stopId", is("Bandra Kurla Complex is not on route S1")));
    }

    @Test
    void validatesEveryField() throws Exception {
        send("{}").andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.*", hasSize(4)));
        send("{\"routeId\":%d,\"stopId\":%d,\"issueType\":\"DELAY\",\"description\":\"   \"}".formatted(s1, siddhivinayak))
                .andExpect(jsonPath("$.fieldErrors.description").isNotEmpty());
        send("{\"routeId\":%d,\"stopId\":%d,\"issueType\":\"DELAY\",\"description\":\"%s\"}"
                .formatted(s1, siddhivinayak, "x".repeat(501))).andExpect(status().isBadRequest());
        send("{\"routeId\":%d,\"stopId\":%d,\"issueType\":\"DELAY\",\"description\":\"%s\"}"
                .formatted(s1, siddhivinayak, "x".repeat(500))).andExpect(status().isCreated());
        send(body(s1, siddhivinayak, "FLAT_TYRE", "")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.issueType", containsString("MISSED_STOP")));
        send("{\"routeId\":%d,\"stopId\":%d,\"issueType\":1,\"description\":\"a\"}".formatted(s1, siddhivinayak))
                .andExpect(status().isBadRequest());
        send(body(s1, siddhivinayak, "DELAY", ",\"delayMinutes\":0")).andExpect(status().isBadRequest());
        send(body(s1, siddhivinayak, "OTHER", ",\"delayMinutes\":5")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.delayMinutes").isNotEmpty());
        send("not json").andExpect(status().isBadRequest());
        send(body(x1, hajiAli, "DELAY", "")).andExpect(status().isConflict());
    }

    @Test
    void followsTheAllowedPathAndKeepsHistory() throws Exception {
        int id = created(body(s1, siddhivinayak, "DELAY", ""));
        move(id, "{\"status\":\"IN_REVIEW\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.report.nextStatuses", contains("RESOLVED")));
        move(id, "{\"status\":\"RESOLVED\",\"note\":\" Extra bus added \"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.report.current", is(false)));
        mvc.perform(get("/api/reports/{id}", id))
                .andExpect(jsonPath("$.report.status", is("RESOLVED")))
                .andExpect(jsonPath("$.history[*].newStatus", contains("OPEN", "IN_REVIEW", "RESOLVED")))
                .andExpect(jsonPath("$.history[2].note", is("Extra bus added")));
    }

    @Test
    void rejectsEveryOtherTransition() throws Exception {
        int id = created(body(s1, siddhivinayak, "DELAY", ""));
        for (String to : new String[] {"OPEN", "RESOLVED"}) {
            move(id, "{\"status\":\"" + to + "\"}").andExpect(status().isConflict());
        }
        move(id, "{\"status\":\"IN_REVIEW\"}").andExpect(status().isOk());
        for (String to : new String[] {"OPEN", "IN_REVIEW"}) {
            move(id, "{\"status\":\"" + to + "\"}").andExpect(status().isConflict());
        }
        move(id, "{\"status\":\"RESOLVED\"}").andExpect(status().isOk());
        for (String to : new String[] {"OPEN", "IN_REVIEW", "RESOLVED"}) {
            move(id, "{\"status\":\"" + to + "\"}").andExpect(status().isConflict());
        }
        move(id, "{}").andExpect(status().isBadRequest());
        mvc.perform(get("/api/reports/{id}", id)).andExpect(jsonPath("$.history", hasSize(3)));
    }

    @Test
    void sameClientKeyStoresOneReport() throws Exception {
        String body = body(s1, siddhivinayak, "DELAY", ",\"clientKey\":\"phone-1-abc\"");
        int first = created(body);
        send(body).andExpect(status().isOk()).andExpect(jsonPath("$.report.id", is(first)));
        mvc.perform(get("/api/reports")).andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void reportedDelayMakesArrivalsEstimatedAndResolvingItUndoesThat() throws Exception {
        // N1 and S1 may be hours away at night, so only check the report's effect when a bus is due soon
        int id = created(body(s1, siddhivinayak, "DELAY", ",\"delayMinutes\":10"));
        String live = mvc.perform(get("/api/routes/{id}/live", s1)).andExpect(jsonPath("$.alerts", hasSize(1)))
                .andExpect(jsonPath("$.vehicles", hasSize(0))).andExpect(jsonPath("$.simulation", nullValue()))
                .andReturn().getResponse().getContentAsString();
        int minutes = JsonPath.read(live, "$.arrivals[0].minMinutes");
        String confidence = JsonPath.read(live, "$.arrivals[0].confidence");
        org.assertj.core.api.Assertions.assertThat(confidence).isEqualTo(minutes <= 60 ? "ESTIMATED" : "SCHEDULED");
        move(id, "{\"status\":\"IN_REVIEW\"}");
        move(id, "{\"status\":\"RESOLVED\"}");
        mvc.perform(get("/api/routes/{id}/live", s1)).andExpect(jsonPath("$.alerts", hasSize(0)))
                .andExpect(jsonPath("$.arrivals[*].confidence", everyItem(is("SCHEDULED"))));
    }

    private ResultActions vote(int id, String phone, boolean stillTrue) throws Exception {
        return mvc.perform(post("/api/reports/" + id + "/votes").contentType(MediaType.APPLICATION_JSON)
                .content("{\"deviceKey\":\"%s\",\"stillTrue\":%s}".formatted(phone, stillTrue)));
    }

    @Test
    void ridersCanEndAnAlertButNotTheOperatorsCase() throws Exception {
        int id = created(body(s1, siddhivinayak, "DELAY", ",\"delayMinutes\":10"));
        vote(id, "phone-aaaa", true).andExpect(status().isOk()).andExpect(jsonPath("$.stillTrueVotes", is(1)));
        vote(id, "phone-aaaa", true).andExpect(jsonPath("$.stillTrueVotes", is(1))); // counted once
        vote(id, "phone-aaaa", false).andExpect(jsonPath("$.stillTrueVotes", is(0)))
                .andExpect(jsonPath("$.noLongerVotes", is(1))).andExpect(jsonPath("$.current", is(true)));
        vote(id, "phone-bbbb", false).andExpect(jsonPath("$.current", is(false)))
                .andExpect(jsonPath("$.status", is("OPEN")));
        vote(id, "phone-cccc", true).andExpect(status().isConflict());
        mvc.perform(get("/api/routes/{id}/live", s1)).andExpect(jsonPath("$.alerts", hasSize(0)));
        vote(99999, "phone-aaaa", true).andExpect(status().isNotFound());
        vote(id, "short", true).andExpect(status().isBadRequest());
    }

    private ResultActions crowd(long route, String phone, String level) throws Exception {
        return mvc.perform(post("/api/routes/" + route + "/crowd").contentType(MediaType.APPLICATION_JSON)
                .content("{\"deviceKey\":\"%s\",\"level\":\"%s\"}".formatted(phone, level)));
    }

    @Test
    void crowdIsTheMiddleAnswerAndOnePhoneCountsOnce() throws Exception {
        mvc.perform(get("/api/routes/{id}/live", s1)).andExpect(jsonPath("$.crowd", nullValue()));
        crowd(s1, "phone-aaaa", "FULL").andExpect(status().isOk()).andExpect(jsonPath("$.level", is("FULL")));
        crowd(s1, "phone-aaaa", "SEATS").andExpect(jsonPath("$.level", is("SEATS"))).andExpect(jsonPath("$.riders", is(1)));
        crowd(s1, "phone-bbbb", "SEATS");
        crowd(s1, "phone-cccc", "FULL").andExpect(jsonPath("$.level", is("SEATS"))).andExpect(jsonPath("$.riders", is(3)));
        created(body(s1, siddhivinayak, "OVERCROWDING", ""));
        created(body(s1, siddhivinayak, "OVERCROWDING", ""));
        mvc.perform(get("/api/routes/{id}/live", s1)).andExpect(jsonPath("$.crowd.level", is("FULL")));
        crowd(s1, "phone-aaaa", "HALF").andExpect(status().isBadRequest());
        crowd(x1, "phone-aaaa", "FULL").andExpect(status().isConflict());
        crowd(99999, "phone-aaaa", "FULL").andExpect(status().isNotFound());
    }

    @Test
    void demoBusGoesLiveAndIsAlwaysMarkedSimulated() throws Exception {
        String bus = "/api/demo/routes/" + s3 + "/bus";
        mvc.perform(post(bus + "/lose-signal")).andExpect(status().isConflict());
        mvc.perform(post(bus).contentType(MediaType.APPLICATION_JSON).content("{\"speed\":99}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post(bus).contentType(MediaType.APPLICATION_JSON).content("{\"speed\":1,\"lateMinutes\":4}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.simulation.speed", is(1)))
                .andExpect(jsonPath("$.vehicles[0].lateMinutes", is(4)))
                .andExpect(jsonPath("$.arrivals[5].confidence", is("LIVE")))
                .andExpect(jsonPath("$.arrivals[5].minMinutes", is(74)));
        mvc.perform(get("/api/stops/{id}/arrivals", bkc))
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[?(@.routeNumber=='S3')].simulated", contains(true)))
                .andExpect(jsonPath("$[?(@.routeNumber=='S4')].simulated", contains(false)));
        mvc.perform(delete(bus)).andExpect(jsonPath("$.simulation", nullValue()))
                .andExpect(jsonPath("$.vehicles", hasSize(0)));
    }

    @Test
    void stopsKnowTheirRoutes() throws Exception {
        mvc.perform(get("/api/stops")).andExpect(jsonPath("$", hasSize(18)))
                .andExpect(jsonPath("$[?(@.name=='Dadar TT')].routes[*].routeNumber", contains("N1", "S1", "S2", "S3")));
    }

    // ---------------------------------------------------------------- accounts

    private ResultActions json(MockHttpServletRequestBuilder request, String body) throws Exception {
        return mvc.perform(request.contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private static String account(String name, String email, String password) {
        return "{\"name\":\"%s\",\"email\":\"%s\",\"password\":\"%s\",\"role\":\"OPERATOR\"}".formatted(name, email, password);
    }

    @Test
    void signUpThenSignIn() throws Exception {
        json(post("/api/auth/register"), account("Asha", " Asha@Example.com ", "Password1")).andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty()).andExpect(jsonPath("$.user.email", is("asha@example.com")))
                .andExpect(jsonPath("$.user.role", is("RIDER"))) // asking to be an operator is ignored
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
        json(post("/api/auth/register"), account("Asha", "ASHA@example.com", "Password1")).andExpect(status().isConflict());
        json(post("/api/auth/login"), "{\"email\":\"ASHA@example.com\",\"password\":\"Password1\"}").andExpect(status().isOk());
        json(post("/api/auth/login"), "{\"email\":\"asha@example.com\",\"password\":\"password1\"}").andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message", is("Wrong email or password")));
        json(post("/api/auth/register"), account("", "nope", "short")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.*", hasSize(3)));
        json(post("/api/auth/register"), account("A", "a@b.co", "onlyletters")).andExpect(status().isBadRequest());
    }

    @Test
    void guessingPasswordsIsStopped() throws Exception {
        String wrong = "{\"email\":\"guess@example.com\",\"password\":\"wrong\"}";
        for (int i = 0; i < 5; i++) {
            json(post("/api/auth/login"), wrong).andExpect(status().isUnauthorized());
        }
        json(post("/api/auth/login"), wrong).andExpect(status().isTooManyRequests());
    }

    @Test
    void onlyOperatorsChangeAStatus() throws Exception {
        int id = created(body(s1, siddhivinayak, "DELAY", ""));
        String to = "{\"status\":\"IN_REVIEW\"}";
        json(patch("/api/reports/" + id + "/status"), to).andExpect(status().isUnauthorized());
        json(patch("/api/reports/" + id + "/status").with(as("rider")), to).andExpect(status().isForbidden());
        json(patch("/api/reports/" + id + "/status").with(as("operator")), to).andExpect(status().isOk());
        mvc.perform(get("/api/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/me").header("Authorization", "Bearer made.up.token")).andExpect(status().isUnauthorized());
    }

    @Test
    void accountKeepsStopAndReports() throws Exception {
        json(put("/api/me/commute").with(as("rider")), "{\"routeId\":%d,\"stopId\":%d}".formatted(s1, siddhivinayak))
                .andExpect(status().isOk());
        json(put("/api/me/commute").with(as("rider")), "{\"routeId\":%d,\"stopId\":%d}".formatted(s1, bkc))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/me").with(as("rider"))).andExpect(jsonPath("$.commute.stopId", is((int) siddhivinayak)));
        json(post("/api/reports").with(as("rider")), body(s1, siddhivinayak, "DELAY", "")).andExpect(status().isCreated());
        created(body(s1, siddhivinayak, "OTHER", "")); // a guest's report
        mvc.perform(get("/api/me/reports").with(as("rider"))).andExpect(jsonPath("$", hasSize(1)));
        mvc.perform(get("/api/me/reports").with(as("operator"))).andExpect(jsonPath("$", hasSize(0)));
    }

    // ---------------------------------------------------------------- map and shared rides

    @Test
    void mapHasRoadsAndStops() throws Exception {
        String json = mvc.perform(get("/api/map")).andExpect(jsonPath("$.routes", hasSize(5)))
                .andExpect(jsonPath("$.stops", hasSize(17))).andReturn().getResponse().getContentAsString();
        List<List<Double>> path = JsonPath.read(json, "$.routes[1].path");
        assertThat(path.size()).isGreaterThan(100);
        for (int i = 1; i < path.size(); i++) { // metres only ever go up
            assertThat(((Number) path.get(i).get(2)).doubleValue()).isGreaterThanOrEqualTo(((Number) path.get(i - 1).get(2)).doubleValue());
        }
        mvc.perform(get("/api/live")).andExpect(jsonPath("$", hasSize(0)));
    }

    private ResultActions ride(String who, long route, long until, boolean simulated) throws Exception {
        return json(post("/api/rides").with(as(who)),
                "{\"routeId\":%d,\"untilStopId\":%d,\"simulated\":%s}".formatted(route, until, simulated));
    }

    private ResultActions at(String who, int ride, List<?> point, int secondsAgo) throws Exception {
        return json(post("/api/rides/" + ride + "/position").with(as(who)),
                "{\"latitude\":%s,\"longitude\":%s,\"accuracy\":10,\"secondsAgo\":%d}".formatted(point.get(0), point.get(1), secondsAgo));
    }

    private List<List<?>> s1Path;

    private List<?> pointAt(double metres) throws Exception {
        if (s1Path == null) {
            s1Path = JsonPath.read(mvc.perform(get("/api/map")).andReturn().getResponse().getContentAsString(), "$.routes[1].path");
        }
        List<List<?>> path = s1Path;
        return path.stream().filter(p -> ((Number) p.get(2)).doubleValue() >= metres).findFirst().orElseThrow();
    }

    /** Drives along S1, a position every 100 metres at normal speed, arriving `endSecondsAgo` seconds ago. */
    private ResultActions drive(String who, int ride, int from, int to, int endSecondsAgo) throws Exception {
        ResultActions last = null;
        for (int m = from; m <= to; m += 100) {
            last = at(who, ride, pointAt(m), endSecondsAgo + (to - m) * 60 / 300);
        }
        return last;
    }

    @Autowired com.transittrack.service.TimetableService timetables;

    /** Real roads are messy: some are driven in and out again. A bus must be followed to the end of every route. */
    @ParameterizedTest
    @CsvSource({"S1,1,5", "S2,1,5", "S3,1,5", "S4,1,5", "N1,1,5", "S1,8,2", "S2,8,2", "S3,8,2", "S4,8,2", "N1,8,2"})
    void everyRouteCanBeFollowedToItsEnd(String number, int speedUp, int everySeconds) {
        var timetable = timetables.of(route(number));
        var progress = timetable.progress();
        var start = java.time.LocalDateTime.of(2026, 1, 5, 8, 0);
        var tracker = new com.transittrack.live.RideTracker(progress, timetable.path(), start, speedUp == 1 ? 1 : 20);
        double worst = 0;
        for (int s = 0; s * speedUp <= progress.totalMinutes() * 60; s += everySeconds) {
            double real = progress.metresAt(s * speedUp / 60.0);
            var points = timetable.path().points();
            int i = 1;
            while (i < points.size() - 1 && points.get(i).metres() < real) {
                i++;
            }
            var p = points.get(i - 1);
            var q = points.get(i);
            double share = q.metres() == p.metres() ? 0 : (real - p.metres()) / (q.metres() - p.metres());
            var verdict = tracker.accept(p.latitude() + share * (q.latitude() - p.latitude()),
                    p.longitude() + share * (q.longitude() - p.longitude()), 10, start.plusSeconds(s));
            assertThat(verdict).as("at %s m, tracker at %s", real, tracker.metres())
                    .isEqualTo(com.transittrack.live.RideTracker.Verdict.ON_ROUTE);
            worst = Math.max(worst, Math.abs(tracker.metres() - real));
        }
        assertThat(worst).as("furthest from the real place").isLessThan(300);
        assertThat(tracker.metres()).isGreaterThan(progress.totalMetres() - 120.0);
    }

    @Test
    void sharedRideBecomesVisibleOnlyAfterTheNextStop() throws Exception {
        int id = JsonPath.read(ride("rider", s1, siddhivinayak, false).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.id");
        at("rider", id, pointAt(1000), 260).andExpect(jsonPath("$.verdict", is("ON_ROUTE")))
                .andExpect(jsonPath("$.visible", is(false))).andExpect(jsonPath("$.visibleAfterStop", is("Crawford Market")));
        mvc.perform(get("/api/routes/{id}/live", s1)).andExpect(jsonPath("$.vehicles", hasSize(0)));

        drive("rider", id, 1000, 1900, 70).andExpect(jsonPath("$.visible", is(true)));
        mvc.perform(get("/api/routes/{id}/live", s1)).andExpect(jsonPath("$.vehicles", hasSize(1)))
                .andExpect(jsonPath("$.vehicles[0].confidence", is("AGEING"))).andExpect(jsonPath("$.simulated", is(false)));
        drive("rider", id, 2000, 2300, 5);
        mvc.perform(get("/api/routes/{id}/live", s1)).andExpect(jsonPath("$.vehicles[0].confidence", is("LIVE")))
                .andExpect(jsonPath("$.arrivals[2].confidence", is("LIVE")));
        mvc.perform(get("/api/live")).andExpect(jsonPath("$[0].routeId", is((int) s1)));

        at("rider", id, List.of(22.60, 72.90), 0).andExpect(jsonPath("$.verdict", is("OFF_ROUTE")));
        at("rider", id, pointAt(6000), 0).andExpect(jsonPath("$.verdict", is("TOO_FAST")));
        at("rider", id, pointAt(300), 0).andExpect(jsonPath("$.verdict", is("WRONG_WAY")));
        at("operator", id, pointAt(2400), 0).andExpect(status().isNotFound()); // someone else's ride

        mvc.perform(delete("/api/rides/" + id).with(as("rider"))).andExpect(jsonPath("$.ended", is(true)))
                .andExpect(jsonPath("$.endReason", is("STOPPED")));
        mvc.perform(get("/api/routes/{id}/live", s1)).andExpect(jsonPath("$.vehicles", hasSize(0)));
        at("rider", id, pointAt(2400), 0).andExpect(jsonPath("$.ended", is(true)));
        mvc.perform(get("/api/me").with(as("rider"))).andExpect(jsonPath("$.ridesHelped", is(1)));
    }

    @Test
    void rideEndsAtTheChosenStopAndTwoSharersAreOneBus() throws Exception {
        int a = JsonPath.read(ride("rider", s1, hajiAli, true).andReturn().getResponse().getContentAsString(), "$.id");
        int b = JsonPath.read(ride("operator", s1, hajiAli, true).andReturn().getResponse().getContentAsString(), "$.id");
        drive("rider", a, 1000, 2500, 32);
        drive("operator", b, 1050, 2550, 30);
        mvc.perform(get("/api/routes/{id}/live", s1)).andExpect(jsonPath("$.vehicles", hasSize(1)))
                .andExpect(jsonPath("$.simulated", is(true)));
        for (int m = 2600; m < 6100; m += 200) { // a pretend ride is faster than a real bus
            at("rider", a, pointAt(m), (6100 - m) / 130);
        }
        at("rider", a, pointAt(6100), 0).andExpect(jsonPath("$.ended", is(true))).andExpect(jsonPath("$.endReason", is("ARRIVED")));
        mvc.perform(delete("/api/rides/" + a).with(as("rider")));
        mvc.perform(delete("/api/rides/" + b).with(as("operator")));
    }

    @Test
    void rideRules() throws Exception {
        json(post("/api/rides"), "{}").andExpect(status().isUnauthorized());
        ride("rider", s1, bkc, false).andExpect(status().isBadRequest());
        ride("rider", s1, stop("CSMT"), false).andExpect(status().isBadRequest()); // the first stop
        ride("rider", x1, hajiAli, false).andExpect(status().isConflict());
        ride("rider", 99999, dadar, false).andExpect(status().isNotFound());
        int first = JsonPath.read(ride("rider", s1, siddhivinayak, false).andReturn().getResponse().getContentAsString(), "$.id");
        ride("rider", s3, bkc, false).andExpect(status().isCreated());
        at("rider", first, pointAt(1000), 0).andExpect(jsonPath("$.endReason", is("REPLACED")));
        json(post("/api/rides/" + first + "/position").with(as("rider")), "{\"latitude\":95,\"longitude\":0,\"accuracy\":5}")
                .andExpect(status().isBadRequest());
    }
}
