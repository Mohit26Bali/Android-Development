package com.campusconnect.config.seed;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.campusconnect.entity.AppUser;
import com.campusconnect.entity.CampusLocation;
import com.campusconnect.entity.Claim;
import com.campusconnect.entity.ItemCategory;
import com.campusconnect.entity.ItemStatus;
import com.campusconnect.entity.LostFoundItem;
import com.campusconnect.entity.ReportType;
import com.campusconnect.repository.AppUserRepository;
import com.campusconnect.repository.ClaimRepository;
import com.campusconnect.repository.ItemRepository;
import com.campusconnect.repository.LocationRepository;

/** Invented posts and claims in every state. The dates are counted from the day the database is first filled. */
@Component
public class ItemSeed {

    private final LocationRepository locations;
    private final AppUserRepository users;
    private final ItemRepository items;
    private final ClaimRepository claims;
    private final Clock clock;
    private final boolean enabled;

    private int number;

    public ItemSeed(LocationRepository locations, AppUserRepository users, ItemRepository items, ClaimRepository claims, Clock clock,
                    @Value("${app.seed.sample-items}") boolean enabled) {
        this.locations = locations;
        this.users = users;
        this.items = items;
        this.claims = claims;
        this.clock = clock;
        this.enabled = enabled;
    }

    void run() {
        if (!enabled) {
            return;
        }
        AppUser anika = users.findByEmail("student@campusconnect.test").orElseThrow();
        AppUser kabir = users.findByEmail("student2@campusconnect.test").orElseThrow();
        AppUser meena = users.findByEmail("desk@campusconnect.test").orElseThrow();
        Instant now = clock.instant();

        // Old, still waiting
        found(null, ItemCategory.CLOTHING, "Grey hoodie", "Plain grey hoodie, zip in front", "Sports Complex", 41, null, "Size M, a gym card in the left pocket").received(now);
        // Picked up long ago
        LostFoundItem umbrella = found(kabir, ItemCategory.OTHER, "Umbrella", "Long black umbrella with a wooden handle", "Bus Stop", 12, "What is wrong with it?", "One rib is bent");
        umbrella.received(now);
        Claim done = claim(umbrella, null, null, "Sana Iqbal", "9000001001", "One of the ribs is bent, and the strap is torn", 11);
        done.approve(meena, null, "204817", ago(10));
        done.handOver(ago(9));
        umbrella.setStatus(ItemStatus.RETURNED);

        // Anika's lost bottle has a good match on the board
        lost(anika, ItemCategory.BOTTLE, "Steel water bottle", "Blue Milton steel bottle with a mountain sticker", "Library", 2);
        found(kabir, ItemCategory.BOTTLE, "Blue steel bottle", "Milton bottle, blue, about one litre", "Reading Room", 1, "What is on the side of it?", "A mountain sticker, half peeled off").received(now);

        // Two people want the same headphones; only one of them knows the detail
        LostFoundItem headphones = found(null, ItemCategory.HEADPHONES, "Black headphones", "Over-ear, black, in a soft case", "Computer Lab", 3, "What else is in the case?", "A blue guitar pick");
        headphones.received(now);
        claim(headphones, kabir, null, "Kabir Shah", "9000000012", "There is a guitar pick in the case, blue I think. The left pad is worn.", 2);
        claim(headphones, null, null, "Rohan Das", "9000001002", "They are black headphones in a soft case.", 1);

        // Approved, waiting for Anika at the desk
        LostFoundItem keys = found(null, ItemCategory.KEYS, "Bunch of keys", "Keys on a metal ring", "Cafeteria", 4, "How many keys, and what hangs on the ring?", "Four keys and a small red torch");
        keys.received(now);
        claim(keys, anika, null, "Anika Rao", "9000000011", "Four keys with a little red torch", 3).approve(meena, "Matches", "518392", ago(1));
        keys.setStatus(ItemStatus.RETURNED);

        // The public only sees that these were found
        found(kabir, ItemCategory.PHONE, "Samsung phone, dark blue", "Cracked corner, clear cover", "Cafeteria", 1, null, "Lock screen shows a brown dog on a beach");
        found(null, ItemCategory.ID_CARD, "Student ID of a second-year student", "Blue lanyard", "Main Block", 0, null, "Name starts with P, number ends in 27").received(now);

        lost(null, ItemCategory.WALLET, "Brown leather wallet", "Small, folds once, with a metro card inside", "Cafeteria", 3);
        lost(kabir, ItemCategory.BOOK, "Physics textbook", "Resnick and Halliday, notes in green ink", "Computer Lab", 5);
        lost(null, ItemCategory.KEYS, "Bicycle key", "Single key with a yellow tag", "Sports Complex", 6);
        found(anika, ItemCategory.BAG, "Red sports bag", "Red bag with one broken zip", "Sports Complex", 2, null, "A towel and a pair of white shoes, size 7");
    }

    private Instant ago(int days) {
        return clock.instant().minusSeconds(days * 86_400L);
    }

    private LostFoundItem lost(AppUser who, ItemCategory category, String name, String description, String place, int daysAgo) {
        return save(who, ReportType.LOST, category, name, description, place, daysAgo, null, null);
    }

    private LostFoundItem found(AppUser who, ItemCategory category, String name, String description, String place, int daysAgo,
                                String question, String secret) {
        return save(who, ReportType.FOUND, category, name, description, place, daysAgo, question == null ? category.question() : question, secret);
    }

    private LostFoundItem save(AppUser who, ReportType type, ItemCategory category, String name, String description, String place,
                               int daysAgo, String question, String secret) {
        CampusLocation location = locations.findByActiveTrueOrderByName().stream().filter(l -> l.getName().equals(place)).findFirst().orElseThrow();
        return items.save(new LostFoundItem("LF-SAMPLE%02d".formatted(++number), who, who == null ? null : who.getName(),
                who == null ? null : who.getContact(), type, category, name, description, location, LocalDate.now(clock).minusDays(daysAgo),
                question, secret, null, ago(daysAgo)));
    }

    private Claim claim(LostFoundItem item, AppUser who, LostFoundItem lost, String name, String contact, String details, int daysAgo) {
        return claims.save(new Claim("CL-SAMPLE%02d".formatted(++number), item, who, lost, name, contact, details, null, ago(daysAgo)));
    }
}
