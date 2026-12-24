package com.greencollect.dto.response;

import java.math.BigDecimal;
import java.util.List;

/** Weighed kilos only. Pickups that were collected without weighing are counted apart, never estimated. */
public record MonthReportResponse(SocietyResponse society, String month, BigDecimal totalKg, List<MaterialTotal> materials,
                                  int pickups, int notWeighed, int homesTakingPart, List<MonthTotal> recentMonths) {

    public record MaterialTotal(Long categoryId, String code, String name, String color, BigDecimal kg) {
    }

    /** month is "2026-12". Oldest first; the last one is the month of this report. */
    public record MonthTotal(String month, BigDecimal totalKg) {
    }
}
