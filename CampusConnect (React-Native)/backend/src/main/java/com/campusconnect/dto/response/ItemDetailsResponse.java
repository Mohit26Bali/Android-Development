package com.campusconnect.dto.response;

import java.util.List;

/** canClaim and canClose say what the person asking may do now. */
public record ItemDetailsResponse(ItemResponse item, boolean canClaim, boolean canClose, List<MatchResponse> matches) {
}
