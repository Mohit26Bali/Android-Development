package com.foodrescue.config.seed;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Runs the demo-data steps in order at startup. Each step skips data that already exists.
 * Organisations are always seeded (people pick one when signing up). Demo logins and the
 * demo donations (owned by the demo donor) are skipped when app.seed.demo-users=false.
 */
@Configuration
public class DemoDataSeeder {

    @Bean
    ApplicationRunner seedDemoData(OrganisationSeed organisations, DonationSeed donations,
                                     UserSeed users,
                                     @Value("${app.seed.demo-users:true}") boolean demoUsers) {
        return args -> {
            organisations.run();   // first: users need organisation ids
            if (demoUsers) {
                users.run();       // then: donations belong to the demo donor
                donations.run();
            }
        };
    }
}
