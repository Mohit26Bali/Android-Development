package com.greencollect;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.ZoneId;

import org.junit.jupiter.api.AfterEach;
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

import com.greencollect.repository.WasteCategoryRepository;
import com.jayway.jsonpath.JsonPath;

/** Who may follow a collector, when, and what they are told. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class LiveRoundTest {

    private static final String NEAR = ",\"latitude\":19.06,\"longitude\":72.90";
    private static final String FAR = ",\"latitude\":19.10,\"longitude\":72.90";

    @Autowired MockMvc mvc;
    @Autowired WasteCategoryRepository categories;

    private final LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));

    @AfterEach
    void endRound() throws Exception { // positions live in memory, so a rollback does not remove them
        end("collector", "round-one");
        end("collector", "round-two");
    }

    private ResultActions send(String who, MockHttpServletRequestBuilder request, String body) throws Exception {
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(body);
        }
        if (who != null) {
            String login = "{\"email\":\"%s@greencollect.test\",\"password\":\"Demo@1234\"}".formatted(who);
            request.header("Authorization", "Bearer " + JsonPath.read(text(send(null, post("/api/auth/login"), login)), "$.token"));
        }
        return mvc.perform(request);
    }

    private static String text(ResultActions r) throws Exception {
        return r.andReturn().getResponse().getContentAsString();
    }

    private String book(String who, LocalDate date, String address, String extra) throws Exception {
        String body = """
                {"requesterName":"Leela","contact":"9000000009","address":"%s","area":"Powai","preferredDate":"%s",
                 "estimatedQuantity":5,"quantityUnit":"KG","items":[{"categoryId":%d}]%s}
                """.formatted(address, date, categories.findAll().get(0).getId(), extra);
        return text(send(who, post("/api/collections"), body).andExpect(status().isCreated()));
    }

    private static int id(String booked) {
        return JsonPath.read(booked, "$.request.id");
    }

    private int planned(String who, String place) throws Exception {
        int id = id(book(who, today, "12 Hill Road", place));
        send("collector", patch("/api/collections/" + id + "/status"), "{\"status\":\"SCHEDULED\",\"date\":\"" + today + "\"}").andExpect(status().isOk());
        return id;
    }

    private ResultActions at(String who, String round, double latitude, double longitude) throws Exception {
        return send(who, put("/api/collector/position"), "{\"roundKey\":\"%s\",\"latitude\":%s,\"longitude\":%s}".formatted(round, latitude, longitude));
    }

    private ResultActions end(String who, String round) throws Exception {
        return send(who, delete("/api/collector/position").param("roundKey", round), null).andExpect(status().isNoContent());
    }

    private ResultActions live(String who, int id) throws Exception {
        return send(who, get("/api/collections/" + id + "/live"), null);
    }

    @Test
    void theResidentSeesTheCollectorComeCloser() throws Exception {
        int mine = planned("resident", FAR);
        int other = planned(null, NEAR);
        live("resident", mine).andExpect(status().isOk()).andExpect(jsonPath("$.state").value("OFF")).andExpect(jsonPath("$.latitude").value(nullValue()));

        at("collector", "round-one", 19.05, 72.90).andExpect(status().isNoContent());
        live("resident", mine).andExpect(jsonPath("$.state").value("LIVE")).andExpect(jsonPath("$.stopsBefore").value(1))
                .andExpect(jsonPath("$.metres").value(allOf(greaterThan(5500), lessThan(5620)))); // 0.05 degrees of latitude

        send("collector", post("/api/collections/" + other + "/weigh-in"),
                "{\"weights\":[{\"categoryId\":%d,\"kg\":2}]}".formatted(categories.findAll().get(0).getId())).andExpect(status().isOk());
        live("resident", mine).andExpect(jsonPath("$.stopsBefore").value(0));

        send("collector", patch("/api/collections/" + mine + "/status"), "{\"status\":\"COLLECTED\"}").andExpect(status().isOk());
        live("resident", mine).andExpect(jsonPath("$.state").value("OFF"));
    }

    @Test
    void onlyThePersonWhoBookedMayFollow() throws Exception {
        int mine = planned("resident", FAR);
        at("collector", "round-one", 19.05, 72.90);
        for (String who : new String[] {null, "manager", "collector2", "collector"}) {
            live(who, mine).andExpect(status().isForbidden());
        }
    }

    @Test
    void aGuestFollowsWithTheReference() throws Exception {
        String booked = book(null, today, "12 Hill Road", "");
        String url = "/api/collections/by-reference/" + JsonPath.read(booked, "$.reference") + "/live";
        send("collector", patch("/api/collections/" + id(booked) + "/status"), "{\"status\":\"SCHEDULED\",\"date\":\"" + today + "\"}").andExpect(status().isOk());
        at("collector", "round-one", 19.05, 72.90);
        // Not on the map, so there is no distance and no count to give
        send(null, get(url), null).andExpect(status().isOk()).andExpect(jsonPath("$.state").value("LIVE"))
                .andExpect(jsonPath("$.metres").value(nullValue())).andExpect(jsonPath("$.stopsBefore").value(nullValue()));
        live(null, id(booked)).andExpect(status().isForbidden());
        send(null, get("/api/collections/by-reference/GC-NOTHERE/live"), null).andExpect(status().isNotFound());
    }

    @Test
    void nothingIsShownForAnotherDay() throws Exception {
        int id = id(book("resident", today.plusDays(1), "12 Hill Road", FAR));
        at("collector", "round-one", 19.05, 72.90);
        live("resident", id).andExpect(jsonPath("$.state").value("OFF"));
        send("collector", patch("/api/collections/" + id + "/status"), "{\"status\":\"SCHEDULED\",\"date\":\"" + today.plusDays(1) + "\"}").andExpect(status().isOk());
        live("resident", id).andExpect(jsonPath("$.state").value("OFF"));
    }

    @Test
    void anEndedRoundDoesNotComeBack() throws Exception {
        int mine = planned("resident", FAR);
        at("collector", "round-one", 19.05, 72.90);
        end("collector", "round-one");
        live("resident", mine).andExpect(jsonPath("$.state").value("OFF"));
        at("collector", "round-one", 19.05, 72.90).andExpect(status().isConflict());
        live("resident", mine).andExpect(jsonPath("$.state").value("OFF"));
        at("collector", "round-two", 19.05, 72.90).andExpect(status().isNoContent());
        live("resident", mine).andExpect(jsonPath("$.state").value("LIVE"));
    }

    @Test
    void stopsAreSortedDuringARound() throws Exception {
        int far = planned(null, FAR);
        int unknown = planned(null, "");
        int near = planned(null, NEAR);
        at("collector", "round-one", 19.05, 72.90);
        assertThat(JsonPath.<java.util.List<Integer>>read(text(send("collector", get("/api/collector/stops"), null)), "$[*].id"))
                .containsExactly(near, far, unknown);
    }

    @Test
    void onlyCollectorsReportAndOnlyRealPlaces() throws Exception {
        at("resident", "round-one", 19, 72).andExpect(status().isForbidden());
        at(null, "round-one", 19, 72).andExpect(status().isUnauthorized());
        at("collector", "round-one", 190, 72).andExpect(status().isBadRequest());
    }

    @Test
    void aHomeInTheSocietyIsOnTheMapByItself() throws Exception {
        String atHome = book("resident", today.plusDays(1), "B-402, Lotus Court (sample)", "");
        assertThat(JsonPath.<Double>read(atHome, "$.request.details.place.latitude")).isEqualTo(19.1266);
        String elsewhere = book("resident", today.plusDays(2), "My office, Fort", "");
        assertThat(JsonPath.<Object>read(elsewhere, "$.request.details.place")).isNull();
    }
}
