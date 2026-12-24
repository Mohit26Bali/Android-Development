package com.foodrescue.config.seed;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Component;

import com.foodrescue.entity.AppUser;
import com.foodrescue.entity.Donation;
import com.foodrescue.entity.DonationCategory;
import com.foodrescue.repository.AppUserRepository;
import com.foodrescue.repository.DonationRepository;

/** Demo donations, all AVAILABLE and owned by the demo donor. Created once, when the table is empty. */
@Component
class DonationSeed {

    private final DonationRepository donations;
    private final AppUserRepository users;

    DonationSeed(DonationRepository donations, AppUserRepository users) {
        this.donations = donations;
        this.users = users;
    }

    void run() {
        if (donations.count() > 0) {
            return;
        }
        // All demo donations belong to the demo donor account (created by UserSeed)
        AppUser donor = users.findByEmailIgnoreCase("donor@foodrescue.com").orElseThrow();
        LocalDateTime now = LocalDateTime.now();
        donations.saveAll(List.of(
                new Donation(donor, "Golden Crust Bakery", "Fresh bread loaves", DonationCategory.BAKERY,
                        "Unsold bread baked this morning, still soft.", "Contains gluten",
                        30, "loaves", "Golden Crust Bakery, MG Road", now.plusDays(1)),
                new Donation(donor, "Spice Garden Restaurant", "Veg biryani trays", DonationCategory.COOKED_MEALS,
                        "Freshly cooked vegetarian biryani, packed in trays.", "Contains nuts",
                        15, "trays", "Spice Garden, Lake View Road", now.plusHours(8)),
                new Donation(donor, "FreshMart Grocery", "Mixed vegetables crate", DonationCategory.FRUITS_VEGETABLES,
                        "Tomatoes, carrots and beans, safe and fresh.", null,
                        25, "kg", "FreshMart, Station Road", now.plusDays(2)),
                new Donation(donor, "Daily Dairy", "Packaged milk", DonationCategory.DAIRY,
                        "Sealed milk packets, two days before best-before date.", "Contains milk",
                        40, "litres", "Daily Dairy, Market Square", now.plusDays(1)),
                new Donation(donor, "Grand Hall Events", "Wedding buffet leftovers", DonationCategory.COOKED_MEALS,
                        "Rice, dal and curries from last night's event.", null,
                        60, "portions", "Grand Hall, Temple Street", now.plusHours(6)),
                new Donation(donor, "Sweet Treats Cafe", "Assorted pastries", DonationCategory.BAKERY,
                        "Pastries and muffins from today.", "Contains eggs and nuts",
                        24, "pieces", "Sweet Treats Cafe, Park Avenue", now.plusHours(10)),
                new Donation(donor, "Corner Store", "Rice and lentils sacks", DonationCategory.GROCERIES,
                        "Sealed 5 kg rice and lentil packs.", null,
                        12, "packs", "Corner Store, Gandhi Nagar", now.plusDays(3)),
                new Donation(donor, "Orchard Fruits", "Apples and bananas", DonationCategory.FRUITS_VEGETABLES,
                        "Slightly bruised but good fruit.", null,
                        18, "kg", "Orchard Fruits, Bus Stand", now.plusDays(1))));
    }
}
