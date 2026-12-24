package com.transittrack.dto.response;

import com.transittrack.entity.RideEnd;
import com.transittrack.live.RideTracker.Verdict;

/**
 * What the sharing rider sees. verdict = was the last position usable (null right after starting).
 * visible = can others see the bus yet; if not, they will after visibleAfterStop.
 */
public record RideResponse(Long id, Long routeId, Long untilStopId, boolean simulated, Verdict verdict,
                           Integer metres, boolean visible, String visibleAfterStop, boolean ended, RideEnd endReason) {
}
