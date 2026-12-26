package com.venuehub.dto.request;

import java.util.Set;

import com.venuehub.entity.UsageType;

/** Step 3 of sign-up: what the member will use VenueHub for. An empty list means "skip". */
public record InterestsRequest(Set<UsageType> interests) {
}
