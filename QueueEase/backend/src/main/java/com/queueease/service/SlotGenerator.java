package com.queueease.service;

import com.queueease.entity.ServiceProvider;
import com.queueease.entity.ServiceSlot;
import com.queueease.repository.ServiceProviderRepository;
import com.queueease.repository.ServiceSlotRepository;
import java.time.*;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Keeps a rolling window of appointment slots in the database so there is always something to book.
 * Idempotent: it only inserts slots that do not exist yet, so running it twice is harmless.
 * Slots run from the provider's opening hour to closing hour, one every `durationMinutes`,
 * with a 13:00-14:00 lunch break for providers open 8+ hours.
 */
@Component
public class SlotGenerator {
    private final ServiceProviderRepository providers;
    private final ServiceSlotRepository slots;

    public SlotGenerator(ServiceProviderRepository providers, ServiceSlotRepository slots) {
        this.providers = providers;
        this.slots = slots;
    }

    /** Runs every night just after midnight so the window keeps moving forward. */
    @Scheduled(cron = "0 10 0 * * *")
    public void nightly() { ensure(0, 7); }

    @Transactional
    public void ensure(int daysBack, int daysAhead) {
        LocalDate first = LocalDate.now().minusDays(daysBack);
        LocalDate last = LocalDate.now().plusDays(daysAhead);
        for (ServiceProvider p : providers.findAll()) {
            Set<LocalDateTime> existing = new HashSet<>(slots.existingStarts(p.getId(), first.atStartOfDay(), last.plusDays(1).atStartOfDay()));
            boolean lunch = p.getCloseHour() - p.getOpenHour() >= 8;
            for (LocalDate d = first; !d.isAfter(last); d = d.plusDays(1)) {
                LocalDateTime start = d.atTime(p.getOpenHour(), 0);
                LocalDateTime close = d.atTime(p.getCloseHour(), 0);
                while (!start.plusMinutes(p.getDurationMinutes()).isAfter(close)) {
                    boolean atLunch = lunch && start.getHour() == 13;
                    if (!atLunch && !existing.contains(start)) {
                        slots.save(new ServiceSlot(p, start, start.plusMinutes(p.getDurationMinutes())));
                    }
                    start = start.plusMinutes(p.getDurationMinutes());
                }
            }
        }
    }
}
