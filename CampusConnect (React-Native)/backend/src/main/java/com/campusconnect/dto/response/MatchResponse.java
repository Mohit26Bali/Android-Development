package com.campusconnect.dto.response;

import java.util.List;

/** A post that could be about the same thing. It is a hint: reasons says why, and there is no percentage. */
public record MatchResponse(ItemResponse item, List<String> reasons) {
}
