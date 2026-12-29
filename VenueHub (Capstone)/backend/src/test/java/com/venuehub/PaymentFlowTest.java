package com.venuehub;

import java.sql.Timestamp;
import java.time.Instant;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;

import com.venuehub.entity.Facility;
import com.venuehub.service.PaymentService;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** VH-08: a priced booking is only HELD until the server confirms payment; the amount is the server's; an unpaid hold is released. */
@TestPropertySource(properties = {"app.payments.enabled=true", "app.payments.provider=demo"})
class PaymentFlowTest extends ApiTestSupport {

    @Autowired private PaymentService payments;
    @Autowired private JdbcTemplate jdbc;

    @Test
    @DisplayName("a free facility is confirmed at once; a priced one is held (PENDING_PAYMENT) with the amount worked out by the server")
    void pricedBookingIsHeld() throws Exception {
        String member = memberToken();
        Facility free = makeFacility(4, 3, 0);
        Facility priced = makeFacility(4, 3, 30000);
        mvc.perform(json(authed(post("/api/v1/reservations"), member), "{\"slotId\":" + slotAt(free, daysAhead(5), 9).getId() + "}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("CONFIRMED"));
        // the request has no amount field at all; even one sent by a cheating client is ignored
        mvc.perform(json(authed(post("/api/v1/reservations"), member), "{\"slotId\":" + slotAt(priced, daysAhead(5), 9).getId() + ",\"hours\":2,\"amountPaise\":1}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING_PAYMENT"))
                .andExpect(jsonPath("$.amountPaise").value(60000))
                .andExpect(jsonPath("$.payBy").exists());
    }

    @Test
    @DisplayName("while a slot is held for payment nobody else can book it; paying confirms the booking")
    void heldThenPaid() throws Exception {
        Facility f = makeFacility(4, 3, 30000);
        var slot = slotAt(f, daysAhead(5), 10);
        String owner = memberToken();
        long id = bookOk(owner, slot);
        assertThat(book(memberToken(), slot).getResponse().getStatus()).isEqualTo(409);
        mvc.perform(authed(post("/api/v1/reservations/" + id + "/demo-pay"), owner))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CONFIRMED"));
    }

    @Test
    @DisplayName("only the owner can pay for a booking (someone else gets 404)")
    void onlyTheOwnerPays() throws Exception {
        Facility f = makeFacility(4, 3, 30000);
        long id = bookOk(memberToken(), slotAt(f, daysAhead(5), 11));
        mvc.perform(authed(post("/api/v1/reservations/" + id + "/demo-pay"), memberToken())).andExpect(status().isNotFound());
        mvc.perform(authed(post("/api/v1/reservations/" + id + "/pay"), memberToken())).andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("an unpaid hold that runs out is released: the booking EXPIRES and the slot can be booked again")
    void expiredHoldReleasesTheSlot() throws Exception {
        Facility f = makeFacility(4, 3, 30000);
        var slot = slotAt(f, daysAhead(5), 12);
        long id = bookOk(memberToken(), slot);
        jdbc.update("update reservations set expires_at = ? where id = ?", Timestamp.from(Instant.now().minusSeconds(60)), id);
        payments.expireOne(id);
        String other = memberToken();
        assertThat(book(other, slot).getResponse().getStatus()).isEqualTo(201);
    }

    @Test
    @DisplayName("giving up an unpaid booking at any time frees the slot, with nothing to refund")
    void givingUpAnUnpaidBooking() throws Exception {
        Facility f = makeFacility(4, 3, 30000);
        var slot = slotAt(f, daysAhead(5), 13);
        String owner = memberToken();
        long id = bookOk(owner, slot);
        assertThat(cancel(owner, id).getResponse().getStatus()).isEqualTo(200);
        assertThat(book(memberToken(), slot).getResponse().getStatus()).isEqualTo(201);
    }
}
