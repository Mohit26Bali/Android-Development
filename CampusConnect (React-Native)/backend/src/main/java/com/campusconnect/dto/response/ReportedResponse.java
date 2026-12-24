package com.campusconnect.dto.response;

import java.util.List;

public record ReportedResponse(String message, String reference, ItemResponse item, List<MatchResponse> matches) {
}
