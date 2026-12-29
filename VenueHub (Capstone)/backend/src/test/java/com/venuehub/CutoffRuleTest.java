package com.venuehub;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.TestPropertySource;

import com.venuehub.entity.Facility;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

/** VH-05: the cancellation cutoff is configured and enforced on the backend (here: 100 hours, so the test needs no waiting). */
@TestPropertySource(properties = "app.cancellation-cutoff-hours=100")
class CutoffRuleTest extends ApiTestSupport {

    @Test
    @DisplayName("inside the cutoff, cancelling is refused with 409 and the booking stays confirmed")
    void insideCutoffIsRefused() throws Exception {
        Facility f = makeFacility();
        String member = memberToken();
        long id = bookOk(member, slotAt(f, daysAhead(2), 10)); // about 48 hours away, inside a 100-hour cutoff
        var result = cancel(member, id);
        assertThat(result.getResponse().getStatus()).isEqualTo(409);
        assertThat(body(result)).contains("Cancellation closed");
        assertThat(body(fetch(member, "/api/v1/reservations/me"))).contains("CONFIRMED");
    }

    @Test
    @DisplayName("before the cutoff, cancelling works")
    void beforeCutoffWorks() throws Exception {
        Facility f = makeFacility();
        String member = memberToken();
        long id = bookOk(member, slotAt(f, daysAhead(8), 10)); // about 190 hours away
        assertThat(cancel(member, id).getResponse().getStatus()).isEqualTo(200);
    }
}
