package com.venuehub.config.seed;

import java.io.IOException;
import java.io.InputStream;
import java.time.LocalTime;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilityType;
import com.venuehub.repository.FacilityRepository;
import com.venuehub.service.FacilityPhotoService;
import com.venuehub.service.GalleryService;

/**
 * The demo facilities, made only when there are none.
 *
 * Two sets, chosen by app.seed.facility-set:
 *  - "showcase" (the default): 18 varied facilities (courts, halls, rooms) across Bengaluru, each with a photo from
 *    src/main/resources/seed-photos (see LICENSES.md there: Pexels photos, demo content). This is what a demo looks like.
 *  - "basic": the original three, with no photos. The automated API checks run on this set, so their numbers stay fixed.
 * Linked to: DemoDataSeeder (runs it), FacilityPhotoService (stores each photo exactly as an administrator's upload would).
 */
@Component
class FacilitySeed {

    private static final Logger log = LoggerFactory.getLogger(FacilitySeed.class);

    /** One demo facility. price is in rupees per hour; the database stores paise. */
    private record Spec(String slug, String name, FacilityType type, String description, String location, int capacity,
                        String rules, LocalTime open, LocalTime close, int maxHours, int priceRupees) { }

    private static final String COURT_RULES = "Non-marking shoes only. Leave the court on time for the next group.";
    private static final String ROOM_RULES = "No food inside. Switch off the screen and lights when you leave.";
    private static final String HALL_RULES = "Tables and chairs must be put back. No loud music after 9 pm.";

    private static LocalTime t(int hour) { return LocalTime.of(hour, 0); }

    private static final List<Spec> SHOWCASE = List.of(
        new Spec("badminton-court-1", "Badminton Court 1", FacilityType.COURT, "Indoor badminton court with a cushioned blue surface and bright, even lighting.", "Sports Complex, Koramangala", 4, COURT_RULES + " Bring your own racket.", t(6), t(22), 2, 300),
        new Spec("indoor-basketball-court", "Indoor Basketball Court", FacilityType.COURT, "Full-height indoor court with a clear floor, a high roof and good daylight.", "Greenfield Sports Club, HSR Layout", 12, COURT_RULES, t(6), t(22), 2, 800),
        new Spec("indoor-tennis-court", "Indoor Tennis Court", FacilityType.COURT, "Covered hard court under arched cloisters: cool, quiet and shaded all day.", "Racquet Club, Indiranagar", 4, COURT_RULES, t(6), t(21), 2, 700),
        new Spec("clay-tennis-court", "Clay Tennis Court", FacilityType.COURT, "Open-air clay courts with floodlights, ideal for early mornings and evenings.", "Lakeview Courts, Jayanagar", 4, COURT_RULES + " Brush the court after use.", t(6), t(19), 2, 600),
        new Spec("futsal-turf", "Futsal Turf", FacilityType.COURT, "Fenced five-a-side turf pitch with marked lines and floodlights.", "Kick Arena, BTM Layout", 14, COURT_RULES + " Turf shoes or trainers only.", t(6), t(23), 2, 1200),
        new Spec("squash-court", "Squash Court", FacilityType.COURT, "Glass-backed squash court with a sprung floor and bright overhead light.", "Active Hub, Whitefield", 4, COURT_RULES + " Eye protection recommended.", t(7), t(21), 2, 400),
        new Spec("community-hall", "Community Hall", FacilityType.HALL, "Large open hall for events, classes and gatherings, with a sprung wooden floor.", "Clubhouse, Ground Floor", 60, HALL_RULES, t(8), t(21), 8, 1500),
        new Spec("sports-arena", "Sports Arena", FacilityType.HALL, "Big indoor arena with hardwood flooring and seating: tournaments and training camps.", "Arena Complex, Yelahanka", 80, HALL_RULES, t(6), t(22), 6, 2500),
        new Spec("seminar-hall", "Seminar Hall", FacilityType.HALL, "Wood-panelled hall with rows of seating, a stage and a lectern for talks and workshops.", "Convention Block, Malleshwaram", 100, HALL_RULES, t(9), t(19), 8, 2000),
        new Spec("banquet-hall", "Banquet Hall", FacilityType.HALL, "Warm stone-walled hall with string lights, set up for dinners and celebrations.", "Stone House Venue, Indiranagar", 120, HALL_RULES, t(10), t(23), 8, 4000),
        new Spec("dance-studio", "Dance Studio", FacilityType.HALL, "Bright studio with a full mirror wall and a smooth floor for dance, yoga and fitness.", "Studio Row, Koramangala", 25, "Clean, soft-soled shoes or bare feet. Leave the mirrors clean.", t(7), t(21), 3, 700),
        new Spec("mini-auditorium", "Mini Auditorium", FacilityType.HALL, "Tiered auditorium with a lit stage: recitals, plays and presentations.", "Arts Centre, Jayanagar", 150, HALL_RULES, t(9), t(21), 6, 3500),
        new Spec("meeting-room-a", "Meeting Room A", FacilityType.ROOM, "Quiet meeting room with a long wooden table, a screen and a whiteboard.", "Admin Block, First Floor", 8, ROOM_RULES, t(9), t(18), 4, 500),
        new Spec("meeting-room-b", "Meeting Room B", FacilityType.ROOM, "Narrow boardroom with a bright window wall, a screen and comfortable chairs.", "Admin Block, Second Floor", 8, ROOM_RULES, t(9), t(18), 4, 500),
        new Spec("training-room", "Training Room", FacilityType.ROOM, "Classroom layout with a projector, a flip chart and room for a full group.", "Learning Centre, Electronic City", 30, ROOM_RULES, t(9), t(19), 6, 1200),
        new Spec("study-hub", "Study Hub", FacilityType.ROOM, "Calm shared study room with long desks and plenty of daylight.", "Library Annex, Jayanagar", 20, "Keep voices low. No food at the desks.", t(7), t(22), 4, 250),
        new Spec("project-room", "Project Room", FacilityType.ROOM, "Colourful team room with a whiteboard wall for planning and stand-ups.", "Innovation Hub, Whitefield", 10, ROOM_RULES, t(9), t(20), 4, 600),
        new Spec("huddle-room", "Huddle Room", FacilityType.ROOM, "Small room for a quick call or a four-person catch-up.", "Tech Park, Electronic City", 4, ROOM_RULES, t(9), t(20), 3, 350)
    );

    private final FacilityRepository facilities;
    private final FacilityPhotoService photos;
    private final GalleryService gallery;
    private final String set;

    FacilitySeed(FacilityRepository facilities, FacilityPhotoService photos, GalleryService gallery, @Value("${app.seed.facility-set:showcase}") String set) {
        this.facilities = facilities;
        this.photos = photos;
        this.gallery = gallery;
        this.set = set;
    }

    void run() {
        if (facilities.count() > 0) return;
        if ("basic".equalsIgnoreCase(set)) {
            basic();
            return;
        }
        for (Spec s : SHOWCASE) {
            Facility saved = facilities.save(new Facility(s.name(), s.type(), s.description(), s.location(), s.capacity(), s.rules(),
                    s.open(), s.close(), s.maxHours(), s.priceRupees() * 100L));
            try (InputStream in = new ClassPathResource("seed-photos/" + s.slug() + ".jpg").getInputStream()) {
                photos.store(saved.getId(), in.readAllBytes());
            } catch (IOException | RuntimeException e) {
                log.warn("No demo photo for {}: {}", s.name(), e.getMessage()); // the app then shows the drawing for its type
            }
            // Some facilities also have extra gallery pictures: <slug>-2.jpg, <slug>-3.jpg
            for (int n = 2; n <= 3; n++) {
                ClassPathResource extra = new ClassPathResource("seed-photos/" + s.slug() + "-" + n + ".jpg");
                if (!extra.exists()) continue;
                try (InputStream in = extra.getInputStream()) {
                    gallery.add(saved.getId(), in.readAllBytes());
                } catch (IOException | RuntimeException e) {
                    log.warn("No gallery photo {} for {}: {}", n, s.name(), e.getMessage());
                }
            }
        }
    }

    // The original three facilities, no photos: what the automated API checks expect.
    private void basic() {
        facilities.save(new Facility("Badminton Court 1", FacilityType.COURT, "Indoor wooden court with good lighting.",
                "Sports Complex, Ground Floor", 4,
                "Non-marking shoes only. Bring your own racket. Leave the court on time for the next group.",
                LocalTime.of(6, 0), LocalTime.of(22, 0), 2, 30_000)); // Rs 300 an hour
        facilities.save(new Facility("Meeting Room A", FacilityType.ROOM, "Quiet room with a screen, whiteboard and video calling.",
                "Admin Block, First Floor", 8,
                "No food inside. Switch off the screen and lights when you leave.",
                LocalTime.of(9, 0), LocalTime.of(18, 0), 4, 50_000)); // Rs 500 an hour
        facilities.save(new Facility("Community Hall", FacilityType.HALL, "Large hall for events, classes and gatherings.",
                "Clubhouse, Ground Floor", 60,
                "Tables and chairs must be put back. No loud music after 9 pm.",
                LocalTime.of(8, 0), LocalTime.of(21, 0), 8, 150_000)); // Rs 1,500 an hour
    }
}
