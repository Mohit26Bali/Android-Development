package com.venuehub;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import com.venuehub.entity.Facility;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Reviews: only after a finished booking, one per member (writing again edits it), names hidden, roles enforced. */
class ReviewRulesTest extends ApiTestSupport {

    @Autowired private JdbcTemplate jdbc;

    /** Books a slot, then moves the booking into the past (a finished booking cannot be made through the API). */
    private void finishedBooking(String token, Facility f, int hour) throws Exception {
        long id = bookOk(token, slotAt(f, daysAhead(5), hour));
        Instant end = Instant.now().minus(2, ChronoUnit.HOURS);
        jdbc.update("update reservations set start_at = ?, end_at = ? where id = ?", Timestamp.from(end.minus(1, ChronoUnit.HOURS)), Timestamp.from(end), id);
    }

    @Test
    @DisplayName("without a finished booking a member cannot review (403) and is not offered the option")
    void needsAFinishedBooking() throws Exception {
        Facility f = makeFacility();
        String member = memberToken();
        mvc.perform(json(authed(put("/api/v1/facilities/" + f.getId() + "/reviews"), member), "{\"rating\":5}")).andExpect(status().isForbidden());
        bookOk(member, slotAt(f, daysAhead(5), 9)); // an UPCOMING booking is not enough
        mvc.perform(json(authed(put("/api/v1/facilities/" + f.getId() + "/reviews"), member), "{\"rating\":5}")).andExpect(status().isForbidden());
        assertThat(body(fetch(member, "/api/v1/facilities/" + f.getId() + "/reviews"))).contains("\"canReview\":false");
    }

    @Test
    @DisplayName("after a finished booking: write, see it, edit it (still one review), and the average follows")
    void writeEditAndAverage() throws Exception {
        Facility f = makeFacility();
        String member = memberToken();
        finishedBooking(member, f, 10);
        assertThat(body(fetch(member, "/api/v1/facilities/" + f.getId() + "/reviews"))).contains("\"canReview\":true");
        mvc.perform(json(authed(put("/api/v1/facilities/" + f.getId() + "/reviews"), member), "{\"rating\":5,\"comment\":\"  Lovely  \"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.comment").value("Lovely")).andExpect(jsonPath("$.mine").value(true));
        mvc.perform(json(authed(put("/api/v1/facilities/" + f.getId() + "/reviews"), member), "{\"rating\":3}")).andExpect(status().isOk());
        String reviews = body(fetch(member, "/api/v1/facilities/" + f.getId() + "/reviews"));
        assertThat(reviews).contains("\"count\":1").contains("\"average\":3.0");
    }

    @Test
    @DisplayName("two members make an average; reviewers are shown as first name and last initial, never an email")
    void averageAndPrivacy() throws Exception {
        Facility f = makeFacility();
        String a = memberToken();
        String b = memberToken();
        finishedBooking(a, f, 11);
        finishedBooking(b, f, 12);
        mvc.perform(json(authed(put("/api/v1/facilities/" + f.getId() + "/reviews"), a), "{\"rating\":5}")).andExpect(status().isOk());
        mvc.perform(json(authed(put("/api/v1/facilities/" + f.getId() + "/reviews"), b), "{\"rating\":4}")).andExpect(status().isOk());
        String reviews = body(fetch(a, "/api/v1/facilities/" + f.getId() + "/reviews"));
        assertThat(reviews).contains("\"count\":2").contains("\"average\":4.5").doesNotContain("@test.venuehub").contains("Member ");
        assertThat(body(fetch(a, "/api/v1/facilities/ratings"))).contains("\"facilityId\":" + f.getId());
    }

    @Test
    @DisplayName("stars must be 1 to 5 and a comment at most 500 characters (400)")
    void validation() throws Exception {
        Facility f = makeFacility();
        String member = memberToken();
        finishedBooking(member, f, 13);
        String url = "/api/v1/facilities/" + f.getId() + "/reviews";
        mvc.perform(json(authed(put(url), member), "{\"rating\":0}")).andExpect(status().isBadRequest());
        mvc.perform(json(authed(put(url), member), "{\"rating\":6}")).andExpect(status().isBadRequest());
        mvc.perform(json(authed(put(url), member), "{\"rating\":4,\"comment\":\"" + "x".repeat(501) + "\"}")).andExpect(status().isBadRequest());
        assertThat(body(fetch(member, url))).contains("\"count\":0");
    }

    @Test
    @DisplayName("an administrator cannot write a review; a member can delete only their own; deleting twice is 404")
    void rolesAndDelete() throws Exception {
        Facility f = makeFacility();
        String member = memberToken();
        finishedBooking(member, f, 14);
        String url = "/api/v1/facilities/" + f.getId() + "/reviews";
        mvc.perform(json(authed(put(url), adminToken()), "{\"rating\":5}")).andExpect(status().isForbidden());
        mvc.perform(json(authed(put(url), member), "{\"rating\":5}")).andExpect(status().isOk());
        mvc.perform(authed(delete(url), memberToken())).andExpect(status().isNotFound()); // someone else has no review there
        mvc.perform(authed(delete(url), member)).andExpect(status().isNoContent());
        mvc.perform(authed(delete(url), member)).andExpect(status().isNotFound());
    }
}
