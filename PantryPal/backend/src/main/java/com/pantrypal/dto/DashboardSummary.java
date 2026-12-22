package com.pantrypal.dto;

import java.util.List;

/** Everything the dashboard needs in ONE call: the four cards plus the "Use soon" list. */
public record DashboardSummary(long totalItems, long expiringSoon, long expired, long lowStock,
                               long shoppingListCount, List<PantryItemResponse> useSoon) {
}
