package com.venuehub.config.seed;

import java.util.List;

import org.springframework.stereotype.Component;

import com.venuehub.entity.AppUser;
import com.venuehub.entity.Facility;
import com.venuehub.entity.Review;
import com.venuehub.repository.AppUserRepository;
import com.venuehub.repository.FacilityRepository;
import com.venuehub.repository.ReviewRepository;

/**
 * Sample reviews so the facility pages are not empty on demo day: a few facilities, two or three reviewers each, mixed
 * ratings and believable comments. Written by the demo members (never the clean guest account, so the guest can still
 * show an empty reviews state). Made once, and only for facilities that exist (the "basic" seed set has three).
 */
@Component
class ReviewSeed {

    private record Sample(String facility, String member, int rating, String comment) {}

    private static final List<Sample> SAMPLES = List.of(
            new Sample("Badminton Court 1", "sachin.suryawanshi@venuehub.com", 5, "Great floor and lighting. We played two hours without a single bad bounce."),
            new Sample("Badminton Court 1", "vinod@venuehub.com", 4, "Good court, easy to find. The changing room could be cleaner."),
            new Sample("Badminton Court 1", "sai.vivek@venuehub.com", 5, "Booked in a minute and the slot was held for us. Will book again."),
            new Sample("Meeting Room A", "vinod@venuehub.com", 4, "Quiet room, the screen worked at once. Perfect for our stand-up."),
            new Sample("Meeting Room A", "sai.vivek@venuehub.com", 3, "Good room but a bit cold with the air conditioning."),
            new Sample("Community Hall", "sachin.suryawanshi@venuehub.com", 5, "Hosted a dance class here. Big mirror wall and plenty of space."),
            new Sample("Community Hall", "sai.vivek@venuehub.com", 4, "Lots of room, easy parking. A little echo when it is full."),
            new Sample("Seminar Hall", "sachin.suryawanshi@venuehub.com", 5, "Sound system and projector were ready. Staff were helpful."),
            new Sample("Banquet Hall", "vinod@venuehub.com", 4, "Beautiful hall for a family function. The price is fair for the size."),
            new Sample("Banquet Hall", "sai.vivek@venuehub.com", 5, "Lovely lighting and a good stage. Guests loved it."),
            new Sample("Squash Court", "sai.vivek@venuehub.com", 4, "Fast court, good ventilation. Bring your own racket."),
            new Sample("Futsal Turf", "sachin.suryawanshi@venuehub.com", 5, "Best turf we have played on. Floodlights are bright."),
            new Sample("Futsal Turf", "vinod@venuehub.com", 4, "Great surface. Gets busy in the evening, so book early."),
            new Sample("Dance Studio", "vinod@venuehub.com", 5, "Sprung floor and mirrors on two walls. Ideal for rehearsals."),
            new Sample("Study Hub", "sai.vivek@venuehub.com", 4, "Quiet and well lit. Plenty of power sockets.")
    );

    private final ReviewRepository reviews;
    private final FacilityRepository facilities;
    private final AppUserRepository users;

    ReviewSeed(ReviewRepository reviews, FacilityRepository facilities, AppUserRepository users) {
        this.reviews = reviews;
        this.facilities = facilities;
        this.users = users;
    }

    void run() {
        if (reviews.count() > 0) return;
        List<Facility> all = facilities.findAll();
        for (Sample s : SAMPLES) {
            Facility facility = all.stream().filter(f -> f.getName().equals(s.facility())).findFirst().orElse(null);
            AppUser member = users.findByEmailIgnoreCase(s.member()).orElse(null);
            if (facility != null && member != null) reviews.save(new Review(facility, member, s.rating(), s.comment()));
        }
    }
}
