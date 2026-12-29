package com.venuehub;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilitySlot;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** VH-06: administrators block slots; a block never silently breaks a booking. */
class AdminBlockTest extends ApiTestSupport {

    private String blockJson(Facility f, FacilitySlot slot) {
        return "{\"facilityId\":" + f.getId() + ",\"startAt\":\"" + slot.getStartAt() + "\",\"endAt\":\"" + slot.getEndAt() + "\",\"reason\":\"Maintenance\"}";
    }

    @Test
    @DisplayName("only an administrator can create a block (a member gets 403)")
    void onlyAdminsBlock() throws Exception {
        Facility f = makeFacility();
        FacilitySlot slot = slotAt(f, daysAhead(6), 9);
        mvc.perform(json(authed(post("/api/v1/admin/facility-blocks"), memberToken()), blockJson(f, slot))).andExpect(status().isForbidden());
        mvc.perform(json(authed(post("/api/v1/admin/facility-blocks"), adminToken()), blockJson(f, slot))).andExpect(status().is2xxSuccessful());
    }

    @Test
    @DisplayName("a blocked slot is not offered and cannot be booked")
    void blockedSlotIsGone() throws Exception {
        Facility f = makeFacility();
        FacilitySlot slot = slotAt(f, daysAhead(6), 10);
        mvc.perform(json(authed(post("/api/v1/admin/facility-blocks"), adminToken()), blockJson(f, slot))).andExpect(status().is2xxSuccessful());
        String member = memberToken();
        String offered = body(fetch(member, "/api/v1/facilities/" + f.getId() + "/availability?date=" + daysAhead(6)));
        assertThat(offered).doesNotContain("\"id\":" + slot.getId() + ",");
        assertThat(book(member, slot).getResponse().getStatus()).isEqualTo(409);
    }

    @Test
    @DisplayName("blocking a period that holds a confirmed booking is refused with 409, and the booking stays")
    void blockCannotBreakABooking() throws Exception {
        Facility f = makeFacility();
        FacilitySlot slot = slotAt(f, daysAhead(6), 11);
        String member = memberToken();
        long id = bookOk(member, slot);
        mvc.perform(json(authed(post("/api/v1/admin/facility-blocks"), adminToken()), blockJson(f, slot))).andExpect(status().isConflict());
        assertThat(body(fetch(member, "/api/v1/reservations/me"))).contains("\"id\":" + id).contains("CONFIRMED");
    }

    @Test
    @DisplayName("the administrator's reservation list shows status and time, and the admin can cancel any booking")
    void adminSeesAndCancels() throws Exception {
        Facility f = makeFacility();
        long id = bookOk(memberToken(), slotAt(f, daysAhead(6), 12));
        String admin = adminToken();
        assertThat(body(fetch(admin, "/api/v1/admin/reservations?size=100"))).contains("\"id\":" + id).contains("\"status\"").contains("startAt");
        mvc.perform(authed(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/v1/admin/reservations/" + id + "/cancel"), admin))
                .andExpect(status().isOk());
    }
}
