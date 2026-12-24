package com.eventhive.config.seed;

import java.time.Clock;

import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import com.eventhive.entity.AppUser;
import com.eventhive.entity.EventStatus;
import com.eventhive.entity.Role;
import com.eventhive.repository.AppUserRepository;
import com.eventhive.repository.EventRepository;

/** Fills an empty database before the server accepts its first request. */
@Component
public class DataSeeder implements SmartInitializingSingleton {

    static final String ORGANISER = "organiser@eventhive.test";
    static final String ORGANISER_2 = "organiser2@eventhive.test";
    static final String PARTICIPANT = "participant@eventhive.test";
    private static final String PASSWORD = "Demo@1234";

    private final AppUserRepository users;
    private final EventRepository events;
    private final EventSeed eventSeed;
    private final PasswordEncoder encoder;
    private final Clock clock;
    private final TransactionTemplate transaction;
    private final boolean demoUsers;
    private final boolean sampleEvents;

    public DataSeeder(AppUserRepository users, EventRepository events, EventSeed eventSeed, PasswordEncoder encoder, Clock clock,
                      TransactionTemplate transaction, @Value("${app.seed.demo-users}") boolean demoUsers,
                      @Value("${app.seed.sample-events}") boolean sampleEvents) {
        this.users = users;
        this.events = events;
        this.eventSeed = eventSeed;
        this.encoder = encoder;
        this.clock = clock;
        this.transaction = transaction;
        this.demoUsers = demoUsers;
        this.sampleEvents = sampleEvents;
    }

    @Override
    public void afterSingletonsInstantiated() {
        transaction.executeWithoutResult(status -> {
            if (demoUsers && !users.existsByEmail(ORGANISER)) {
                user("Leela Menon", ORGANISER, Role.ORGANISER);
                user("Farhan Sheikh", ORGANISER_2, Role.ORGANISER);
                user("Tara Joshi", PARTICIPANT, Role.PARTICIPANT);
                user("Nikhil Rao", "participant2@eventhive.test", Role.PARTICIPANT);
            }
            // Sample events pass like real ones. When none is left ahead, a new set is added, so the app is never empty in a demo
            if (demoUsers && sampleEvents && !events.existsByStatusAndStartTimeAfter(EventStatus.OPEN, clock.instant())) {
                eventSeed.run();
            }
        });
    }

    private void user(String name, String email, Role role) {
        users.save(new AppUser(name, email, encoder.encode(PASSWORD), role, clock.instant()));
    }
}
