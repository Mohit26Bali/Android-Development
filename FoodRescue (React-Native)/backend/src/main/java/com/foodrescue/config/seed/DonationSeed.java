package com.foodrescue.config.seed;

import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Component;

import com.foodrescue.entity.AppUser;
import com.foodrescue.entity.Donation;
import com.foodrescue.entity.DonationCategory;
import com.foodrescue.entity.DonationStatus;
import com.foodrescue.entity.Organisation;
import com.foodrescue.entity.Reservation;
import com.foodrescue.entity.ReservationStatus;
import com.foodrescue.repository.AppUserRepository;
import com.foodrescue.repository.DonationRepository;
import com.foodrescue.repository.OrganisationRepository;
import com.foodrescue.repository.ReservationRepository;
import com.foodrescue.service.PhotoService;

/**
 * Demo donations owned by the demo donor, created once when the table is empty. Eight are open.
 * Three more are already collected, so the impact strip has real numbers to show. A photo is attached
 * only where the picture really shows that food (files in resources/seed-photos); the rest have none.
 */
@Component
class DonationSeed {

    private final DonationRepository donations;
    private final PhotoService photos;
    private final AppUserRepository users;
    private final OrganisationRepository organisations;
    private final ReservationRepository reservations;

    DonationSeed(DonationRepository donations, PhotoService photos, AppUserRepository users,
                 OrganisationRepository organisations, ReservationRepository reservations) {
        this.donations = donations;
        this.photos = photos;
        this.users = users;
        this.organisations = organisations;
        this.reservations = reservations;
    }

    void run() {
        if (donations.count() > 0) {
            return;
        }
        // All demo donations belong to the demo donor account (created by UserSeed)
        AppUser donor = users.findByEmailIgnoreCase("donor@foodrescue.com").orElseThrow();
        LocalDateTime now = LocalDateTime.now();

        save(new Donation(donor, "Golden Crust Bakery", "Fresh bread loaves", DonationCategory.BAKERY,
                "Unsold bread baked this morning, still soft.", "Contains gluten",
                30, "loaves", "Golden Crust Bakery, MG Road", now.plusDays(1)), "bakery-1.jpg");
        save(new Donation(donor, "Spice Garden Restaurant", "Veg biryani trays", DonationCategory.COOKED_MEALS,
                "Freshly cooked vegetarian biryani, packed in trays.", "Contains nuts",
                15, "trays", "Spice Garden, Lake View Road", now.plusHours(8)), "cooked-meals-7.jpg");
        save(new Donation(donor, "FreshMart Grocery", "Mixed vegetables crate", DonationCategory.FRUITS_VEGETABLES,
                "Tomatoes, carrots and beans, safe and fresh.", null,
                25, "kg", "FreshMart, Station Road", now.plusDays(2)), "fruits-vegetables-2.jpg");
        save(new Donation(donor, "Daily Dairy", "Packaged milk", DonationCategory.DAIRY,
                "Sealed milk packets, two days before best-before date.", "Contains milk",
                40, "litres", "Daily Dairy, Market Square", now.plusDays(1)), "dairy-6.jpg");
        save(new Donation(donor, "Grand Hall Events", "Wedding buffet leftovers", DonationCategory.COOKED_MEALS,
                "Rice, dal and curries from last night's event.", null,
                60, "portions", "Grand Hall, Temple Street", now.plusHours(6)), "other-8.jpg");
        save(new Donation(donor, "Sweet Treats Cafe", "Assorted pastries", DonationCategory.BAKERY,
                "Pastries and muffins from today.", "Contains eggs and nuts",
                24, "pieces", "Sweet Treats Cafe, Park Avenue", now.plusHours(10)), "bakery-2.jpg");
        save(new Donation(donor, "Corner Store", "Rice and lentils sacks", DonationCategory.GROCERIES,
                "Sealed 5 kg rice and lentil packs.", null,
                12, "packs", "Corner Store, Gandhi Nagar", now.plusDays(3)), "groceries-5.jpg");
        // No photo on purpose: none of the stock pictures shows these exact fruits
        save(new Donation(donor, "Orchard Fruits", "Apples and bananas", DonationCategory.FRUITS_VEGETABLES,
                "Slightly bruised but good fruit.", null,
                18, "kg", "Orchard Fruits, Bus Stand", now.plusDays(1)), null);

        seedCollected(donor, now);
    }

    // Past donations that were collected by organisations: they feed the impact numbers
    private void seedCollected(AppUser donor, LocalDateTime now) {
        List<Organisation> orgs = organisations.findByActiveTrueOrderByNameAsc();
        if (orgs.size() < 3) {
            return;
        }
        collected(donor, orgs.get(0), new Donation(donor, "Golden Crust Bakery", "Day-old bread and buns",
                DonationCategory.BAKERY, "Collected yesterday.", "Contains gluten",
                40, "pieces", "Golden Crust Bakery, MG Road", now.minusDays(1)), "bakery-1.jpg");
        collected(donor, orgs.get(1), new Donation(donor, "FreshMart Grocery", "Seasonal vegetables",
                DonationCategory.FRUITS_VEGETABLES, "Collected two days ago.", null,
                30, "kg", "FreshMart, Station Road", now.minusDays(2)), "fruits-vegetables-2.jpg");
        collected(donor, orgs.get(2), new Donation(donor, "Spice Garden Restaurant", "Packed lunch boxes",
                DonationCategory.COOKED_MEALS, "Collected three days ago.", null,
                50, "boxes", "Spice Garden, Lake View Road", now.minusDays(3)), null);
    }

    private void collected(AppUser donor, Organisation organisation, Donation donation, String photoFile) {
        donation.setStatus(DonationStatus.COMPLETED);
        save(donation, photoFile);
        Reservation reservation = new Reservation(donation, organisation, null);
        reservation.setStatus(ReservationStatus.COMPLETED);
        reservations.save(reservation);
    }

    private void save(Donation donation, String photoFile) {
        byte[] picture = photoFile == null ? null : readPhoto(photoFile);
        donation.setHasPhoto(picture != null);
        Donation saved = donations.save(donation);
        if (picture != null) {
            photos.save(saved.getId(), "image/jpeg", picture);
        }
    }

    private byte[] readPhoto(String file) {
        try (InputStream in = getClass().getResourceAsStream("/seed-photos/" + file)) {
            return in == null ? null : in.readAllBytes();
        } catch (IOException e) {
            return null;
        }
    }
}
