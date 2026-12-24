package com.foodrescue.config.seed;

import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.foodrescue.entity.AppUser;
import com.foodrescue.entity.Organisation;
import com.foodrescue.entity.Role;
import com.foodrescue.repository.AppUserRepository;
import com.foodrescue.repository.OrganisationRepository;

/**
 * Demo logins, created when missing. Password for all: Demo@1234 (local use only).
 * The first three organisations get a login so two organisations can compete for a donation.
 */
@Component
class UserSeed {

    private static final String DEMO_PASSWORD = "Demo@1234";

    private final AppUserRepository users;
    private final OrganisationRepository organisations;
    private final PasswordEncoder encoder;

    UserSeed(AppUserRepository users, OrganisationRepository organisations, PasswordEncoder encoder) {
        this.users = users;
        this.organisations = organisations;
        this.encoder = encoder;
    }

    void run() {
        seed("Demo Donor", "donor@foodrescue.com", Role.DONOR, null, "9876500001", "12 MG Road, Bengaluru 560001");
        seed("Demo Operator", "operator@foodrescue.com", Role.OPERATOR, null, "9876500002", "FoodRescue Hub, 4 Station Road, Bengaluru 560002");

        List<Organisation> orgs = organisations.findAll();
        String[] emails = {"kitchen@foodrescue.com", "foodbank@foodrescue.com", "shelter@foodrescue.com"};
        for (int i = 0; i < emails.length && i < orgs.size(); i++) {
            Organisation org = orgs.get(i);
            seed(org.getName(), emails[i], Role.ORGANISATION, org.getId(), "98765000" + (11 + i),
                    (10 + i) + " Community Lane, Bengaluru 56000" + (3 + i));
        }
    }

    private void seed(String name, String email, Role role, Long organisationId, String phone, String address) {
        if (!users.existsByEmailIgnoreCase(email)) {
            users.save(new AppUser(name, email, encoder.encode(DEMO_PASSWORD), role, organisationId, phone, address));
        }
    }
}
