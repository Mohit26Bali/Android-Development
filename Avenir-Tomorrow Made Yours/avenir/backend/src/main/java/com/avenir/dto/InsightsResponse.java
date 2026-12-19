package com.avenir.dto;

import java.math.BigDecimal;
import java.util.List;

/** The last six months of the customer's money, ready to draw as charts. */
public record InsightsResponse(
        List<Month> months,         // oldest first, always 6 entries
        BigDecimal thisMonthIn,
        BigDecimal thisMonthOut,
        List<Slice> outBreakdown,   // where the money went, by kind
        List<Slice> topRecipients   // who received the most, at most 5
) {
    /** One bar pair: month is "2026-12". */
    public record Month(String month, BigDecimal moneyIn, BigDecimal moneyOut) {}

    /** One slice of a chart. */
    public record Slice(String label, BigDecimal amount) {}
}
