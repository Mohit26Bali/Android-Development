package com.venuehub.service;

import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import com.venuehub.entity.Reservation;

/**
 * Small helpers for the words used in notices: a booking's time and an amount of money.
 *
 * Linked to: ReservationService and PaymentService (both write notices). Kept in one place so a booking reads the
 * same in every message.
 */
final class BookingText {

    private BookingText() {
    }

    /** "Tue 29 Dec, 10:00 to 12:00" in venue time. */
    static String when(Reservation r, ZoneId zone) {
        return DateTimeFormatter.ofPattern("EEE d MMM, HH:mm", Locale.ENGLISH).format(r.getStartAt().atZone(zone))
                + " to " + DateTimeFormatter.ofPattern("HH:mm", Locale.ENGLISH).format(r.getEndAt().atZone(zone));
    }

    /** "Rs 1,500" (whole rupees) or "Rs 1,500.50". Paise are the stored unit; this is only for reading. */
    static String rupees(long paise) {
        return paise % 100 == 0 ? String.format(Locale.ENGLISH, "Rs %,d", paise / 100)
                : String.format(Locale.ENGLISH, "Rs %,d.%02d", paise / 100, paise % 100);
    }
}
