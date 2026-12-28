package com.venuehub.config.seed;

import java.time.LocalDate;

import org.springframework.beans.factory.annotation.Value;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.venuehub.config.BookingProperties;
import com.venuehub.repository.FacilityRepository;
import com.venuehub.service.SlotGenerator;

/**
 * Runs at startup. Demo accounts and facilities are made once. Slots are topped up on every start
 * for the next days, so the demo never runs out of future slots.
 */
@Configuration
public class DemoDataSeeder {

    @Bean
    ApplicationRunner seedDemoData(UserSeed users, FacilitySeed facilitySeed, PurposeSeed purposeSeed, ReservationSeed bookings, ReviewSeed reviewSeed, HistorySeed history,
                                   FacilityRepository facilities, SlotGenerator slots, BookingProperties rules,
                                   @Value("${app.seed.demo-data:true}") boolean demoData) {
        return args -> {
            if (!demoData) return;
            long started = System.currentTimeMillis();
            users.run();
            facilitySeed.run();
            purposeSeed.run();
            LocalDate today = LocalDate.now(rules.zone());
            facilities.findByActiveTrueOrderByName().forEach(f -> {
                for (int day = 0; day < rules.slotDaysAhead(); day++) {
                    slots.generate(f, today.plusDays(day));
                }
            });
            bookings.run();
            reviewSeed.run();
            history.run();
            // The "Started ..." line is printed BEFORE this runner finishes, so this is the line to wait for.
            LoggerFactory.getLogger(DemoDataSeeder.class).info("Demo data ready in {} ms", System.currentTimeMillis() - started);
        };
    }
}
