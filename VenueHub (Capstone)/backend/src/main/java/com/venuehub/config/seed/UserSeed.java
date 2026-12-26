package com.venuehub.config.seed;

import java.util.Set;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.venuehub.entity.AppUser;
import com.venuehub.entity.Role;
import com.venuehub.entity.UsageType;
import com.venuehub.repository.AppUserRepository;

/**
 * Demo accounts: the project team, plus one clean "guest" that never books (so empty screens can always be shown).
 * All use the same documented demo password. Phone numbers are made up.
 */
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
        seed("Mohit Bali", "mohit.bali@venuehub.com", Role.ADMIN, "9876510001",
                "VenueHub Office, 3 Station Road", "Bengaluru", "560003", Set.of());
        seed("Sachin Suryawanshi", "sachin.suryawanshi@venuehub.com", Role.MEMBER, "9876510002",
                "12 Lake View Road", "Bengaluru", "560001", Set.of(UsageType.SPORTS_FITNESS, UsageType.MEETINGS));
        seed("Vinod", "vinod@venuehub.com", Role.MEMBER, "9876510003",
                "45 Park Street", "Bengaluru", "560002", Set.of(UsageType.EVENTS_PARTIES));
        seed("Sai Vivek", "sai.vivek@venuehub.com", Role.MEMBER, "9876510004",
                "8 Garden Road", "Bengaluru", "560004", Set.of(UsageType.STUDY_PRACTICE, UsageType.CLASSES_WORKSHOPS));
        // Finished profile, no bookings and no notifications, ever: for showing the empty screens.
        seed("Demo Guest", "guest@venuehub.com", Role.MEMBER, "9876510005",
                "21 Rose Lane", "Bengaluru", "560005", Set.of());
    }

    private void seed(String name, String email, Role role, String phone, String addressLine, String city,
                      String pinCode, Set<UsageType> interests) {
        if (users.existsByEmailIgnoreCase(email)) return;
        AppUser user = new AppUser(name, email, encoder.encode(DEMO_PASSWORD), role, phone, addressLine, city, pinCode);
        user.finishOnboarding(interests);
        users.save(user);
    }
}
