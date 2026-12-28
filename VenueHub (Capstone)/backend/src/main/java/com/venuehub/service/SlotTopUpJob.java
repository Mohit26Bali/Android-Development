package com.venuehub.service;

import java.time.LocalDate;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.venuehub.config.BookingProperties;
import com.venuehub.entity.Facility;
import com.venuehub.repository.FacilityRepository;

/**
 * Keeps the bookable window rolling forward: every so often, makes sure every active facility has slots for the next
 * app.slot-days-ahead days.
 *
 * Linked to: SlotGenerator (does the work, and is safe to run twice), FacilityRepository. Why it exists: slots were only made
 * when a facility was created and at start-up (and only with demo data on), so a backend that stayed up for days would
 * quietly run out of future slots. This job is what keeps a real, long-running venue bookable. An administrator can also
 * make slots by hand from the app (POST /admin/slots).
 */
@Component
public class SlotTopUpJob {

    private static final Logger log = LoggerFactory.getLogger(SlotTopUpJob.class);

    private final FacilityRepository facilities;
    private final SlotGenerator generator;
    private final BookingProperties rules;

    public SlotTopUpJob(FacilityRepository facilities, SlotGenerator generator, BookingProperties rules) {
        this.facilities = facilities;
        this.generator = generator;
        this.rules = rules;
    }

    @Scheduled(fixedDelayString = "#{${app.slots.top-up-seconds} * 1000}", initialDelayString = "#{${app.slots.top-up-seconds} * 1000}")
    public void topUp() {
        LocalDate today = LocalDate.now(rules.zone());
        int made = 0;
        for (Facility facility : facilities.findByActiveTrueOrderByName()) {
            for (int day = 0; day < rules.slotDaysAhead(); day++) {
                try {
                    made += generator.generate(facility, today.plusDays(day));
                } catch (DataIntegrityViolationException e) {
                    // another thread made the same slot a moment ago: the unique key refused the copy, which is fine
                    log.debug("Slot already made for facility {} on day +{}", facility.getId(), day);
                }
            }
        }
        if (made > 0) log.info("Slot top-up made {} new slots", made);
    }
}
