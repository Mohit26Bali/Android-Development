package com.eventhive.config.seed;

import static com.eventhive.entity.EventCategory.COMMUNITY;
import static com.eventhive.entity.EventCategory.CULTURE;
import static com.eventhive.entity.EventCategory.SPORTS;
import static com.eventhive.entity.EventCategory.TECHNOLOGY;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

import org.springframework.stereotype.Component;

import com.eventhive.entity.AppUser;
import com.eventhive.entity.Event;
import com.eventhive.entity.EventCategory;
import com.eventhive.entity.Registration;
import com.eventhive.entity.RegistrationStatus;
import com.eventhive.repository.AppUserRepository;
import com.eventhive.repository.EventRepository;
import com.eventhive.repository.RegistrationRepository;
import com.eventhive.service.Keys;

/** Invented events in Mumbai for the next weeks: roomy, nearly full, full with people waiting, and two that are over. */
@Component
public class EventSeed {

    private static final String[] FIRST = {"Ravi", "Farah", "Neha", "Dev", "Maria", "Arjun", "Sana", "Kabir", "Isha", "Joel", "Meera", "Omkar"};
    private static final String[] LAST = {"Menon", "Khan", "Joshi", "Patil", "Dsouza", "Rao", "Shetty"};

    private final EventRepository events;
    private final RegistrationRepository registrations;
    private final AppUserRepository users;
    private final Keys keys;
    private final Clock clock;
    private int person;

    public EventSeed(EventRepository events, RegistrationRepository registrations, AppUserRepository users, Keys keys, Clock clock) {
        this.events = events;
        this.registrations = registrations;
        this.users = users;
        this.keys = keys;
        this.clock = clock;
    }

    void run() {
        AppUser leela = users.findByEmail(DataSeeder.ORGANISER).orElseThrow();
        AppUser farhan = users.findByEmail(DataSeeder.ORGANISER_2).orElseThrow();
        AppUser tara = users.findByEmail(DataSeeder.PARTICIPANT).orElseThrow();

        Event talk = event(leela, -9, "18:00", 2, "Night photography walk", CULTURE, "Gateway of India, Colaba", 20,
                "A slow walk along the water with cameras and phones. Bring a small tripod if you have one.");
        people(talk, 13, 0);
        register(talk, tara, "Tara Joshi", "participant@eventhive.test", RegistrationStatus.ACTIVE);
        people(event(farhan, -4, "07:00", 2, "Sunday lake clean-up", COMMUNITY, "Powai Lake, main gate", 40,
                "Gloves and bags are provided. Wear closed shoes."), 28, 0);

        people(event(leela, 1, "18:30", 2, "Build your first mobile app", TECHNOLOGY, "Seminar Hall 2, Powai", 40,
                "Make a small app and run it on your own phone before you go home. Bring a laptop with 10 GB free. No experience needed."), 31, 0);
        Event football = event(farhan, 2, "06:30", 2, "Five-a-side football morning", SPORTS, "Turf Park, Andheri West", 20,
                "Teams are made on the spot, so come alone or with friends. Bibs and water are there.");
        people(football, 20, 3);
        Event folk = event(leela, 2, "19:00", 3, "Folk songs on the terrace", CULTURE, "Community Terrace, Bandra West", 60,
                "Four singers, no microphones. Sit on the floor, sing along if you know the words.");
        people(folk, 42, 0);
        register(folk, tara, "Tara Joshi", "participant@eventhive.test", RegistrationStatus.ACTIVE);
        people(event(farhan, 4, "17:00", 2, "Repair cafe", COMMUNITY, "Resident Hall, Chembur", 24,
                "Bring a broken lamp, fan or toy. Volunteers help you repair it. If it cannot be saved, we recycle it."), 22, 0);
        people(event(leela, 5, "18:00", 2, "Python for people with spreadsheets", TECHNOLOGY, "Computer Lab 1, Powai", 30,
                "Turn the spreadsheet you copy by hand every week into ten lines of code."), 9, 0);
        people(event(farhan, 7, "16:00", 3, "Table tennis open", SPORTS, "Sports Complex, Dadar", 32,
                "Knock-out rounds for beginners and for club players. Bats can be borrowed."), 17, 0);
        people(event(leela, 8, "11:00", 4, "Block printing workshop", CULTURE, "Art Room, Fort", 12,
                "Carve a small block and print it on a cotton bag, which you take home."), 12, 5);
        people(event(farhan, 11, "09:00", 3, "Tree census walk", COMMUNITY, "Joggers Park, Bandra West", 50,
                "We count and name the trees of the neighbourhood. A botanist comes with us."), 14, 0);
        people(event(leela, 13, "10:00", 8, "Campus hack day", TECHNOLOGY, "Innovation Lab, Powai", 100,
                "One day, teams of up to four, one theme that is announced in the morning. Lunch is included."), 64, 0);
        people(event(farhan, 16, "19:30", 2, "Open mic: short stories", CULTURE, "Book House, Matunga", 45,
                "Five minutes each, any language. Listeners are just as welcome."), 6, 0);
        people(event(leela, 20, "06:00", 2, "Marine Drive sunrise run", SPORTS, "Marine Drive, Churchgate end", 150,
                "Five easy kilometres, nobody is left behind. Tea afterwards."), 71, 0);
    }

    private Event event(AppUser by, int day, String time, int hours, String title, EventCategory category, String venue, int seats, String text) {
        Instant start = LocalDate.now(clock).plusDays(day).atTime(LocalTime.parse(time)).atZone(clock.getZone()).toInstant();
        Event e = new Event(by, clock.instant().minus(Duration.ofDays(15)));
        e.describe(title, category, text, venue, start, start.plus(Duration.ofHours(hours)), seats);
        return events.save(e);
    }

    private void people(Event event, int seats, int waiting) {
        for (int i = 0; i < seats + waiting; i++, person++) {
            String name = FIRST[person % FIRST.length] + " " + LAST[person % LAST.length];
            register(event, null, name, "90000%05d".formatted(person), i < seats ? RegistrationStatus.ACTIVE : RegistrationStatus.WAITING);
        }
    }

    private void register(Event event, AppUser user, String name, String contact, RegistrationStatus status) {
        registrations.save(new Registration(keys.reference(), event, user, name, contact, contact, null, status, null,
                clock.instant().minus(Duration.ofDays(10))));
    }
}
