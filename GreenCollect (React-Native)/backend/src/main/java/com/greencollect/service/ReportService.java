package com.greencollect.service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.greencollect.dto.response.MonthReportResponse;
import com.greencollect.dto.response.SocietyResponse;
import com.greencollect.entity.CollectionRequest;
import com.greencollect.entity.Society;
import com.greencollect.entity.WasteCategory;
import com.greencollect.exception.InvalidFieldException;
import com.greencollect.repository.CollectionRequestRepository;

/** The society's monthly record of recyclables. Not an official filing: it only covers what this app collected. */
@Service
@Transactional(readOnly = true)
public class ReportService {

    private static final int MONTHS_SHOWN = 6;

    private final CollectionRequestRepository requests;
    private final AccountService accounts;
    private final Clock clock;

    public ReportService(CollectionRequestRepository requests, AccountService accounts, Clock clock) {
        this.requests = requests;
        this.accounts = accounts;
        this.clock = clock;
    }

    public MonthReportResponse month(Long managerId, YearMonth asked) {
        Society society = accounts.require(managerId).getSociety();
        YearMonth month = asked == null ? YearMonth.now(clock) : asked;
        if (month.isAfter(YearMonth.now(clock))) {
            throw new InvalidFieldException("month", "This month has not started yet");
        }
        YearMonth first = month.minusMonths(MONTHS_SHOWN - 1);
        Map<YearMonth, List<CollectionRequest>> byMonth = requests
                .findCollected(society.getId(), startOf(first), startOf(month.plusMonths(1))).stream()
                .collect(Collectors.groupingBy(r -> YearMonth.from(r.getCollectedAt().atZone(clock.getZone()))));
        List<CollectionRequest> now = byMonth.getOrDefault(month, List.of());

        List<MonthReportResponse.MonthTotal> recent = first.atDay(1).datesUntil(month.plusMonths(1).atDay(1), java.time.Period.ofMonths(1))
                .map(YearMonth::from).map(m -> new MonthReportResponse.MonthTotal(m.toString(), total(byMonth.getOrDefault(m, List.of())))).toList();
        // One home = one address, also when somebody booked without an account
        long homes = now.stream().map(r -> r.getAddress().toLowerCase(Locale.ROOT)).distinct().count();
        int notWeighed = (int) now.stream().filter(r -> r.totalKg() == null).count();
        return new MonthReportResponse(SocietyResponse.from(society), month.toString(), total(now), materials(now), now.size(),
                notWeighed, (int) homes, recent);
    }

    /** Heaviest first. */
    private static List<MonthReportResponse.MaterialTotal> materials(List<CollectionRequest> collected) {
        Map<Long, MonthReportResponse.MaterialTotal> totals = new HashMap<>();
        collected.stream().flatMap(r -> r.getItems().stream()).filter(i -> i.getWeighedKg() != null && i.getWeighedKg().signum() > 0)
                .forEach(i -> {
                    WasteCategory c = i.getCategory();
                    totals.merge(c.getId(), new MonthReportResponse.MaterialTotal(c.getId(), c.getCode(), c.getName(), c.getColor(), i.getWeighedKg()),
                            (a, b) -> new MonthReportResponse.MaterialTotal(a.categoryId(), a.code(), a.name(), a.color(), a.kg().add(b.kg())));
                });
        return totals.values().stream().sorted((a, b) -> b.kg().compareTo(a.kg())).toList();
    }

    private static BigDecimal total(List<CollectionRequest> collected) {
        return collected.stream().map(CollectionRequest::totalKg).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private Instant startOf(YearMonth month) {
        return month.atDay(1).atStartOfDay(clock.getZone()).toInstant();
    }
}
