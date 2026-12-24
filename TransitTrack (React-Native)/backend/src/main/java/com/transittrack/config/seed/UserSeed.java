package com.transittrack.config.seed;

import java.time.Clock;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.transittrack.entity.AppUser;
import com.transittrack.entity.Role;
import com.transittrack.repository.AppUserRepository;

/** Two accounts to try the app with. The operator can only be made here, never by signing up. */
@Component
public class UserSeed {

    static final String PASSWORD = "Demo@1234";

    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final Clock clock;
    private final boolean enabled;

    public UserSeed(AppUserRepository users, PasswordEncoder encoder, Clock clock,
                    @Value("${app.seed.demo-users}") boolean enabled) {
        this.users = users;
        this.encoder = encoder;
        this.clock = clock;
        this.enabled = enabled;
    }

    void run() {
        if (enabled) {
            add("Demo Rider", "rider@transittrack.test", Role.RIDER);
            add("Demo Operator", "operator@transittrack.test", Role.OPERATOR);
        }
    }

    private void add(String name, String email, Role role) {
        if (!users.existsByEmail(email)) {
            users.save(new AppUser(name, email, encoder.encode(PASSWORD), role, clock.instant()));
        }
    }
}
