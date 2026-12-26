package com.venuehub.config.seed;

import java.util.Set;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.venuehub.entity.AppUser;
import com.venuehub.entity.Role;
import com.venuehub.entity.UsageType;
import com.venuehub.repository.AppUserRepository;

/** Demo accounts. All use the same documented demo password. */
@Component
class UserSeed {

    static final String DEMO_PASSWORD = "Demo@1234";

    private final AppUserRepository users;
    private final PasswordEncoder encoder;

    UserSeed(AppUserRepository users, PasswordEncoder encoder) {
        this.users = users;
        this.encoder = encoder;
    }

    void run() {
        seed("Asha Member", "member@venuehub.com", Role.MEMBER, "9876510001", "12 Lake View Road, Bengaluru 560001",
                Set.of(UsageType.SPORTS_FITNESS, UsageType.MEETINGS));
        seed("Ravi Member", "member2@venuehub.com", Role.MEMBER, "9876510002", "45 Park Street, Bengaluru 560002",
                Set.of(UsageType.EVENTS_PARTIES));
        seed("Meera Admin", "admin@venuehub.com", Role.ADMIN, "9876510003", "VenueHub Office, 3 Station Road, Bengaluru 560003",
                Set.of());
    }

    private void seed(String name, String email, Role role, String phone, String address, Set<UsageType> interests) {
        if (users.existsByEmailIgnoreCase(email)) return;
        AppUser user = new AppUser(name, email, encoder.encode(DEMO_PASSWORD), role, phone, address);
        user.finishOnboarding(interests);
        users.save(user);
    }
}
