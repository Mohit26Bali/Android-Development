package com.venuehub;

import java.time.LocalDate;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilitySlot;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** VH-02 to VH-05: browsing, availability, booking, ownership and cancelling. (Spec: business rules and persistence tests.) */
class BookingRulesTest extends ApiTestSupport {

    @Test
    @DisplayName("the facility list shows only active facilities, with the details the spec asks for")
    void listShowsActiveOnly() throws Exception {
        String member = memberToken();
        Facility open = makeFacility();
        Facility closed = makeFacility();
        closed.setActive(false);
        facilities.save(closed);
        String list = body(fetch(member, "/api/v1/facilities"));
        assertThat(list).contains(open.getName()).doesNotContain(closed.getName());
        mvc.perform(authed(get("/api/v1/facilities/" + open.getId()), member))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value(open.getName()))
                .andExpect(jsonPath("$.location").value("Test Road"))
                .andExpect(jsonPath("$.capacity").value(4))
                .andExpect(jsonPath("$.rules").value("Be kind."))
                .andExpect(jsonPath("$.openingTime").exists())
                .andExpect(jsonPath("$.closingTime").exists());
    }

    @Test
    @DisplayName("availability needs a date, and a past date is refused")
    void availabilityValidation() throws Exception {
        String member = memberToken();
        Facility f = makeFacility();
        mvc.perform(authed(get("/api/v1/facilities/" + f.getId() + "/availability"), member)).andExpect(status().isBadRequest());
        mvc.perform(authed(get("/api/v1/facilities/" + f.getId() + "/availability?date=2020-01-01"), member)).andExpect(status().is4xxClientError());
    }

    @Test
    @DisplayName("a booked slot disappears from availability, and the response shows no member details")
    void bookedSlotIsNotAvailable() throws Exception {
        String member = memberToken();
        Facility f = makeFacility();
        LocalDate day = daysAhead(4);
        FacilitySlot slot = slotAt(f, day, 10);
        String before = body(fetch(member, "/api/v1/facilities/" + f.getId() + "/availability?date=" + day));
        assertThat(before).contains("\"id\":" + slot.getId());
        bookOk(member, slot);
        String after = body(fetch(memberToken(), "/api/v1/facilities/" + f.getId() + "/availability?date=" + day));
        assertThat(after).doesNotContain("\"id\":" + slot.getId() + ",").doesNotContain("Member ").doesNotContain("@test.venuehub");
    }

    @Test
    @DisplayName("booking a free slot is 201, CONFIRMED, and linked to the signed-in member")
    void bookingWorks() throws Exception {
        String member = memberToken();
        Facility f = makeFacility();
        FacilitySlot slot = slotAt(f, daysAhead(4), 11);
        mvc.perform(json(authed(post("/api/v1/reservations"), member), "{\"slotId\":" + slot.getId() + ",\"attendees\":2}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.facilityName").value(f.getName()))
                .andExpect(jsonPath("$.attendees").value(2));
    }

    @Test
    @DisplayName("a second booking of the same slot is rejected with 409")
    void secondBookingIsRejected() throws Exception {
        Facility f = makeFacility();
        FacilitySlot slot = slotAt(f, daysAhead(4), 12);
        bookOk(memberToken(), slot);
        assertThat(book(memberToken(), slot).getResponse().getStatus()).isEqualTo(409);
    }

    @Test
    @DisplayName("a member sees only their own reservations")
    void onlyOwnReservations() throws Exception {
        Facility f = makeFacility();
        String a = memberToken();
        String b = memberToken();
        long mine = bookOk(a, slotAt(f, daysAhead(4), 13));
        long theirs = bookOk(b, slotAt(f, daysAhead(4), 14));
        String listA = body(fetch(a, "/api/v1/reservations/me"));
        assertThat(listA).contains("\"id\":" + mine).doesNotContain("\"id\":" + theirs);
    }

    @Test
    @DisplayName("someone else's reservation cannot be cancelled: it looks like it does not exist (404)")
    void cannotCancelAnotherMembersBooking() throws Exception {
        Facility f = makeFacility();
        long id = bookOk(memberToken(), slotAt(f, daysAhead(4), 15));
        assertThat(cancel(memberToken(), id).getResponse().getStatus()).isEqualTo(404);
    }

    @Test
    @DisplayName("cancelling frees the slot for someone else, and cancelling again is harmless")
    void cancelFreesTheSlot() throws Exception {
        Facility f = makeFacility();
        FacilitySlot slot = slotAt(f, daysAhead(4), 16);
        String owner = memberToken();
        long id = bookOk(owner, slot);
        mvc.perform(authed(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/v1/reservations/" + id + "/cancel"), owner))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED"));
        assertThat(cancel(owner, id).getResponse().getStatus()).isEqualTo(200); // idempotent
        assertThat(book(memberToken(), slot).getResponse().getStatus()).isEqualTo(201); // the slot is free again
    }

    @Test
    @DisplayName("more people than the capacity, or more hours than allowed, is refused and nothing is saved")
    void capacityAndHoursAreEnforced() throws Exception {
        String member = memberToken();
        Facility f = makeFacility(4, 2, 0);
        FacilitySlot slot = slotAt(f, daysAhead(5), 9);
        mvc.perform(json(authed(post("/api/v1/reservations"), member), "{\"slotId\":" + slot.getId() + ",\"attendees\":9}")).andExpect(status().is4xxClientError());
        mvc.perform(json(authed(post("/api/v1/reservations"), member), "{\"slotId\":" + slot.getId() + ",\"hours\":3}")).andExpect(status().is4xxClientError());
        assertThat(body(fetch(member, "/api/v1/reservations/me"))).isEqualTo("[]");
    }

    @Test
    @DisplayName("a multi-hour booking holds every hour, and one of them being taken refuses the whole booking")
    void multiHourBooking() throws Exception {
        Facility f = makeFacility(4, 3, 0);
        LocalDate day = daysAhead(5);
        FacilitySlot nine = slotAt(f, day, 9);
        slotAt(f, day, 10);
        FacilitySlot eleven = slotAt(f, day, 11);
        mvc.perform(json(authed(post("/api/v1/reservations"), memberToken()), "{\"slotId\":" + nine.getId() + ",\"hours\":3}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.hours").value(3));
        // 11:00 is part of that booking now
        assertThat(book(memberToken(), eleven).getResponse().getStatus()).isEqualTo(409);
    }

    @Test
    @DisplayName("an unknown slot is 404, and a booking creates a notification for the member")
    void unknownSlotAndNotification() throws Exception {
        String member = memberToken();
        mvc.perform(json(authed(post("/api/v1/reservations"), member), "{\"slotId\":999999}")).andExpect(status().isNotFound());
        Facility f = makeFacility();
        bookOk(member, slotAt(f, daysAhead(5), 17));
        assertThat(body(fetch(member, "/api/v1/notifications"))).contains("Booking confirmed");
    }
}
