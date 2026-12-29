package com.venuehub;

import java.time.LocalDate;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.TestPropertySource;

import com.venuehub.entity.Facility;

import static org.assertj.core.api.Assertions.assertThat;

/** The monthly booking limit (here 2), counted by the date of the slot; cancelling gives the allowance back. */
@TestPropertySource(properties = "app.limits.per-month=2")
class BookingLimitTest extends ApiTestSupport {

    private LocalDate nextMonth(int day) {
        return LocalDate.now(rules.zone()).plusMonths(1).withDayOfMonth(day);
    }

    @Test
    @DisplayName("the third booking in one month is refused (409) and says why")
    void thirdBookingIsRefused() throws Exception {
        Facility f = makeFacility();
        String member = memberToken();
        bookOk(member, slotAt(f, nextMonth(5), 9));
        bookOk(member, slotAt(f, nextMonth(6), 9));
        var third = book(member, slotAt(f, nextMonth(7), 9));
        assertThat(third.getResponse().getStatus()).isEqualTo(409);
        assertThat(body(third)).contains("limit of 2");
    }

    @Test
    @DisplayName("another month, and another member, are not affected")
    void otherMonthAndOtherMemberAreFree() throws Exception {
        Facility f = makeFacility();
        String member = memberToken();
        bookOk(member, slotAt(f, nextMonth(5), 10));
        bookOk(member, slotAt(f, nextMonth(6), 10));
        assertThat(book(member, slotAt(f, nextMonth(7), 10)).getResponse().getStatus()).isEqualTo(409);
        assertThat(book(member, slotAt(f, LocalDate.now(rules.zone()).plusMonths(2).withDayOfMonth(5), 10)).getResponse().getStatus()).isEqualTo(201);
        assertThat(book(memberToken(), slotAt(f, nextMonth(7), 11)).getResponse().getStatus()).isEqualTo(201);
    }

    @Test
    @DisplayName("cancelling a booking gives the allowance back")
    void cancelFreesAllowance() throws Exception {
        Facility f = makeFacility();
        String member = memberToken();
        long first = bookOk(member, slotAt(f, nextMonth(8), 9));
        bookOk(member, slotAt(f, nextMonth(9), 9));
        assertThat(book(member, slotAt(f, nextMonth(10), 9)).getResponse().getStatus()).isEqualTo(409);
        assertThat(cancel(member, first).getResponse().getStatus()).isEqualTo(200);
        assertThat(book(member, slotAt(f, nextMonth(10), 9)).getResponse().getStatus()).isEqualTo(201);
    }
}
