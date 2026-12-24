package com.campusconnect.dto.response;

import java.util.List;

/** The desk's work: claims to decide, approved claims to hand over, found items not handed in yet, and old ones. */
public record DeskResponse(List<ClaimResponse> toReview, List<ClaimResponse> toHandOver, List<ItemResponse> notReceived,
                           List<ItemResponse> waitingLong) {
}
