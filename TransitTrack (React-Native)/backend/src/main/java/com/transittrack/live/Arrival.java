package com.transittrack.live;

import java.time.LocalDateTime;

/**
 * The next bus at one stop. minMinutes and maxMinutes differ only when confidence is AGEING.
 * All three values are null if the route has no trips at all.
 */
public record Arrival(int sequence, LocalDateTime planned, Confidence confidence,
                      Integer minMinutes, Integer maxMinutes) {
}
