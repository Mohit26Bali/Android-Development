package com.campusconnect.config.seed;

import java.time.Clock;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.campusconnect.entity.AppUser;
import com.campusconnect.entity.CampusLocation;
import com.campusconnect.entity.Role;
import com.campusconnect.repository.AppUserRepository;
import com.campusconnect.repository.LocationRepository;

/** Fills an empty database once, before the server accepts its first request. */
@Component
public class DataSeeder implements org.springframework.beans.factory.SmartInitializingSingleton {

    private static final String PASSWORD = "Demo@1234";

    private final LocationRepository locations;
    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final Clock clock;
    private final ItemSeed itemSeed;
    private final org.springframework.transaction.support.TransactionTemplate transaction;
    private final boolean demoUsers;

    public DataSeeder(LocationRepository locations, AppUserRepository users, PasswordEncoder encoder, Clock clock, ItemSeed itemSeed,
                      org.springframework.transaction.support.TransactionTemplate transaction,
                      @Value("${app.seed.demo-users}") boolean demoUsers) {
        this.locations = locations;
        this.users = users;
        this.encoder = encoder;
        this.clock = clock;
        this.itemSeed = itemSeed;
        this.transaction = transaction;
        this.demoUsers = demoUsers;
    }

    @Override
    public void afterSingletonsInstantiated() {
        transaction.executeWithoutResult(status -> {
            if (locations.count() > 0) {
                return;
            }
            place("Library", "Library");
            place("Reading Room", "Library");
            place("Cafeteria", "Main Block");
            place("Main Block", "Main Block");
            place("Computer Lab", "Main Block");
            place("Sports Complex", "Sports Complex");
            place("Bus Stop", "Main Gate");
            if (demoUsers) {
                user("Anika Rao", "student@campusconnect.test", Role.MEMBER, "9000000011");
                user("Kabir Shah", "student2@campusconnect.test", Role.MEMBER, "9000000012");
                user("Meena Pillai", "desk@campusconnect.test", Role.STAFF, "9000000013");
                user("Joseph Mathew", "desk2@campusconnect.test", Role.STAFF, "9000000014");
                itemSeed.run();
            }
        });
    }

    private void place(String name, String building) {
        locations.save(new CampusLocation(name, building));
    }

    private void user(String name, String email, Role role, String contact) {
        users.save(new AppUser(name, email, encoder.encode(PASSWORD), role, contact, clock.instant()));
    }
}
