package com.greencollect.config.seed;

import java.time.Clock;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.greencollect.entity.AppUser;
import com.greencollect.entity.Place;
import com.greencollect.entity.Role;
import com.greencollect.entity.Society;
import com.greencollect.repository.AppUserRepository;
import com.greencollect.repository.SocietyRepository;

/** Three invented societies, and one account for each role. Collectors and managers can only be made here. */
@Component
public class PeopleSeed {

    private static final String PASSWORD = "Demo@1234";

    private final SocietyRepository societies;
    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final Clock clock;
    private final boolean demoUsers;

    public PeopleSeed(SocietyRepository societies, AppUserRepository users, PasswordEncoder encoder, Clock clock,
                      @Value("${app.seed.demo-users}") boolean demoUsers) {
        this.societies = societies;
        this.users = users;
        this.encoder = encoder;
        this.clock = clock;
        this.demoUsers = demoUsers;
    }

    void run() {
        Society lotus = societies.save(new Society("Lotus Court (sample)", "Lake Road, Powai, Mumbai", "Powai", 180, new Place(19.1266, 72.9050)));
        societies.save(new Society("Harbour View (sample)", "Station Road, Chembur, Mumbai", "Chembur", 96, new Place(19.0620, 72.9010)));
        societies.save(new Society("Palm Terrace (sample)", "Link Road, Andheri West, Mumbai", "Andheri West", 240, new Place(19.1360, 72.8296)));
        if (demoUsers) {
            add("Asha Nair", "resident@greencollect.test", Role.RESIDENT, lotus, "B-402", "9000000001");
            add("Imran Shaikh", "collector@greencollect.test", Role.COLLECTOR, null, null, "9000000002");
            add("Sunita Pawar", "collector2@greencollect.test", Role.COLLECTOR, null, null, "9000000003");
            add("Kiran Desai", "manager@greencollect.test", Role.MANAGER, lotus, null, "9000000004");
        }
    }

    private void add(String name, String email, Role role, Society society, String home, String contact) {
        users.save(new AppUser(name, email, encoder.encode(PASSWORD), role, society, home, contact, clock.instant()));
    }
}
