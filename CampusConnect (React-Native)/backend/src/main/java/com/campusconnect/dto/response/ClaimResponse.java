package com.campusconnect.dto.response;

import java.time.Instant;

import com.campusconnect.entity.Claim;
import com.campusconnect.entity.ClaimStatus;

/** pickupCode is only filled for the claimant, after approval and until the pickup. item is what the person asking may see of it. */
public record ClaimResponse(Long id, ItemResponse item, String claimantName, String contact, String identifyingDetails,
                            ClaimStatus status, String decisionNote, String reference, String pickupCode, boolean mine,
                            Instant createdAt, Instant reviewedAt, Instant handedOverAt) {

    public static ClaimResponse forClaimant(Claim c) {
        boolean waiting = c.getStatus() == ClaimStatus.APPROVED && c.getHandedOverAt() == null;
        return of(c, ItemResponse.open(c.getItem()), c.getReference(), waiting ? c.getPickupCode() : null, true);
    }

    /** mine: the staff member's own claim, which a colleague has to decide. */
    public static ClaimResponse forDesk(Claim c, boolean mine) {
        return of(c, ItemResponse.forDesk(c.getItem()), null, null, mine);
    }

    private static ClaimResponse of(Claim c, ItemResponse item, String reference, String code, boolean mine) {
        return new ClaimResponse(c.getId(), item, c.getClaimantName(), c.getContact(), c.getIdentifyingDetails(), c.getStatus(),
                c.getDecisionNote(), reference, code, mine, c.getCreatedAt(), c.getReviewedAt(), c.getHandedOverAt());
    }
}
