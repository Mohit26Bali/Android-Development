package com.venuehub;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;
import com.venuehub.config.BookingProperties;
import com.venuehub.entity.AppUser;
import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilitySlot;
import com.venuehub.entity.FacilityType;
import com.venuehub.entity.Role;
import com.venuehub.repository.AppUserRepository;
import com.venuehub.repository.FacilityRepository;
import com.venuehub.repository.FacilitySlotRepository;
import com.venuehub.service.SlotGenerator;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

/**
 * Shared helpers for the integration tests. Every test runs against the REAL application (all layers, real security, real
 * database rules) on an in-memory H2 database, and talks to it only through HTTP-style requests (MockMvc), exactly as the
 * mobile app does. Each test makes its own members and facilities with unique names, so tests never disturb each other.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class ApiTestSupport {

    public static final String PASSWORD = "Test@12345";
    private static final AtomicInteger COUNTER = new AtomicInteger();

    @Autowired protected MockMvc mvc;
    @Autowired protected AppUserRepository users;
    @Autowired protected FacilityRepository facilities;
    @Autowired protected FacilitySlotRepository slots;
    @Autowired protected SlotGenerator slotGenerator;
    @Autowired protected PasswordEncoder encoder;
    @Autowired protected BookingProperties rules;

    protected static int unique() {
        return COUNTER.incrementAndGet();
    }

    // ---- people

    protected AppUser makeUser(Role role) {
        int n = unique();
        AppUser user = new AppUser((role == Role.ADMIN ? "Admin " : "Member ") + n, "user" + n + "@test.venuehub", encoder.encode(PASSWORD), role);
        user.finishOnboarding(Set.of());
        return users.save(user);
    }

    /** Signs the user in through the real login endpoint and returns the token. */
    protected String login(AppUser user) throws Exception {
        MvcResult result = mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + user.getEmail() + "\",\"password\":\"" + PASSWORD + "\"}")).andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

    protected String memberToken() throws Exception {
        return login(makeUser(Role.MEMBER));
    }

    protected String adminToken() throws Exception {
        return login(makeUser(Role.ADMIN));
    }

    // ---- facilities and slots

    protected Facility makeFacility(int capacity, int maxHours, long pricePaise) {
        int n = unique();
        return facilities.save(new Facility("Test Court " + n, FacilityType.COURT, "A court for tests.", "Test Road", capacity,
                "Be kind.", LocalTime.of(0, 0), LocalTime.of(23, 59), maxHours, pricePaise));
    }

    protected Facility makeFacility() {
        return makeFacility(4, 3, 0);
    }

    /** The slot at the given hour on a day (making the day's slots first). */
    protected FacilitySlot slotAt(Facility facility, LocalDate day, int hour) {
        slotGenerator.generate(facility, day);
        Instant start = day.atTime(hour, 0).atZone(rules.zone()).toInstant();
        return slots.findByFacilityIdAndStartAt(facility.getId(), start).orElseThrow();
    }

    protected LocalDate daysAhead(int days) {
        return LocalDate.now(rules.zone()).plusDays(days);
    }

    // ---- requests

    protected MockHttpServletRequestBuilder authed(MockHttpServletRequestBuilder builder, String token) {
        return builder.header("Authorization", "Bearer " + token);
    }

    protected MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder builder, String body) {
        return builder.contentType(MediaType.APPLICATION_JSON).content(body);
    }

    protected MvcResult book(String token, FacilitySlot slot) throws Exception {
        return mvc.perform(json(authed(post("/api/v1/reservations"), token), "{\"slotId\":" + slot.getId() + "}")).andReturn();
    }

    protected long bookOk(String token, FacilitySlot slot) throws Exception {
        MvcResult result = book(token, slot);
        if (result.getResponse().getStatus() != 201) {
            throw new AssertionError("Booking failed: " + result.getResponse().getStatus() + " " + result.getResponse().getContentAsString());
        }
        return ((Number) JsonPath.read(result.getResponse().getContentAsString(), "$.id")).longValue();
    }

    protected MvcResult cancel(String token, long reservationId) throws Exception {
        return mvc.perform(authed(patch("/api/v1/reservations/" + reservationId + "/cancel"), token)).andReturn();
    }

    protected MvcResult fetch(String token, String path) throws Exception {
        return mvc.perform(authed(get(path), token)).andReturn();
    }

    protected String body(MvcResult result) throws Exception {
        return result.getResponse().getContentAsString();
    }

    protected MvcResult putJson(String token, String path, String json) throws Exception {
        return mvc.perform(json(authed(put(path), token), json)).andReturn();
    }
}
