package com.transittrack.dto.response;

import com.transittrack.entity.CrowdLevel;

/** How full riders say the bus is. riders = how many said something recently, minutesAgo = the newest of them. */
public record CrowdResponse(CrowdLevel level, int riders, int minutesAgo) {
}
