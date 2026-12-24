package com.foodrescue.dto.response;

/** The numbers shown in the impact strip on the Discover screen. */
public record StatsResponse(long donationsRescued, long organisationsHelped, long availableNow) {
}
