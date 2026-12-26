package com.venuehub.config.seed;

import java.time.LocalDate;

import org.springframework.beans.factory.annotation.Value;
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
    ApplicationRunner seedDemoData(UserSeed users, FacilitySeed facilitySeed, ReservationSeed bookings,
                                   FacilityRepository facilities, SlotGenerator slots, BookingProperties rules,
                                   @Value("${app.seed.demo-data:true}") boolean demoData) {
        return args -> {
            if (!demoData) return;
            users.run();
            facilitySeed.run();
            LocalDate today = LocalDate.now(rules.zone());
            facilities.findByActiveTrueOrderByName().forEach(f -> {
                for (int day = 0; day < rules.slotDaysAhead(); day++) {
                    slots.generate(f, today.plusDays(day));
                }
            });
            bookings.run();
        };
    }
}
