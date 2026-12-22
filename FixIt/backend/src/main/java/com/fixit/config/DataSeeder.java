package com.fixit.config;

import com.fixit.entity.*;
import com.fixit.repository.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Seeds a lived-in apartment complex on an empty database: four accounts and 13 requests in every status, with full
 * status histories and a few SLA breaches. Everything is relative to now so the dashboard always looks alive.
 */
@Component
public class DataSeeder implements CommandLineRunner {
    private final AppUserRepository users;
    private final MaintenanceRequestRepository requests;
    private final StatusHistoryRepository history;
    private final PasswordEncoder encoder;

    public DataSeeder(AppUserRepository users, MaintenanceRequestRepository requests, StatusHistoryRepository history, PasswordEncoder encoder) {
        this.users = users;
        this.requests = requests;
        this.history = history;
        this.encoder = encoder;
    }

    /** One step of a request's past: moved to `to` after `afterHours` hours, with a technician note. */
    private record Step(Status to, int afterHours, String note) {}
    private static Step step(Status to, int afterHours, String note) { return new Step(to, afterHours, note); }

    @Override
    @Transactional
    public void run(String... args) {
        if (users.count() > 0) return;
        // Password for all demo accounts: Fixit@123. The first two can switch between resident and technician.
        String hash = encoder.encode("Fixit@123");
        AppUser anaya = users.save(new AppUser("Anaya Bhide", "anaya@fixit.demo", "B-402", Set.of(Role.RESIDENT, Role.TECHNICIAN), hash));
        AppUser dev = users.save(new AppUser("Dev Malhotra", "dev@fixit.demo", "A-1101", Set.of(Role.RESIDENT, Role.TECHNICIAN), hash));
        AppUser ira = users.save(new AppUser("Ira Joshi", "ira@fixit.demo", "C-205", Set.of(Role.RESIDENT), hash));
        AppUser kunal = users.save(new AppUser("Kunal Pawar", "kunal@fixit.demo", "Maintenance desk", Set.of(Role.TECHNICIAN), hash));

        //   resident, title, description, category, location, priority, age (hours), visit in (days), technician steps...
        seed(anaya, kunal, "Kitchen tap leaking under the sink", "Water drips steadily from the pipe joint below the kitchen sink. The cabinet floor is getting wet.",
                "Plumbing", "Kitchen", Priority.HIGH, 30, 1);
        seed(anaya, kunal, "Bedroom ceiling fan wobbles and is noisy", "The fan shakes on medium and high speed and makes a rattling sound.",
                "Electrical", "Master bedroom", Priority.MEDIUM, 20, null,
                step(Status.IN_PROGRESS, 6, "Technician assigned. Visit planned for tomorrow 11 AM."));
        seed(anaya, kunal, "Washing machine will not drain", "Water stays in the drum after the wash cycle and the machine shows an error code.",
                "Appliance", "Utility area", Priority.HIGH, 50, null,
                step(Status.IN_PROGRESS, 3, "Inspected: the drain pump is blocked and worn."),
                step(Status.ON_HOLD, 8, "Waiting for a replacement pump (ETA 2 days)."));
        seed(anaya, kunal, "Damp patch on living room wall", "A growing damp patch with peeling paint below the window.",
                "Painting", "Living room", Priority.MEDIUM, 140, null,
                step(Status.IN_PROGRESS, 5, "Moisture source found at the terrace joint."),
                step(Status.ON_HOLD, 20, "Paused for waterproofing to cure."),
                step(Status.IN_PROGRESS, 60, "Cured. Re-plastering the wall."),
                step(Status.RESOLVED, 90, "Patch repaired and repainted. Please avoid touching it for 24 hours."));
        seed(anaya, kunal, "Deep clean after renovation work", "Dust and paint marks everywhere after the carpentry work. Needs a full deep clean.",
                "Cleaning", "Whole flat", Priority.LOW, 2, 3);
        seed(dev, kunal, "AC blowing warm air", "The split AC runs but the room never cools below 29 degrees.",
                "Air Conditioning", "Guest bedroom", Priority.HIGH, 10, null,
                step(Status.IN_PROGRESS, 2, "Gas level check scheduled for this evening."));
        seed(dev, kunal, "Main door lock is jammed", "The key turns halfway and then sticks. I am worried about being locked out.",
                "Carpentry", "Entrance", Priority.HIGH, 100, null,
                step(Status.IN_PROGRESS, 1, "Locksmith is on the way."),
                step(Status.RESOLVED, 4, "Lock cylinder replaced and 3 new keys handed over."));
        seed(dev, kunal, "Ants near the kitchen window", "A trail of small ants coming in along the window frame.",
                "Pest Control", "Kitchen", Priority.LOW, 5, 2);
        seed(dev, kunal, "Kitchen drawer is stuck", "The cutlery drawer will not open fully; the runner seems bent.",
                "Carpentry", "Kitchen", Priority.MEDIUM, 150, null,
                step(Status.IN_PROGRESS, 10, "Runner removed for repair."),
                step(Status.RESOLVED, 40, "Runner replaced. Drawer glides smoothly."));
        seed(ira, kunal, "Bathroom tube light flickers", "The tube light flickers for a minute every time it is switched on.",
                "Electrical", "Bathroom", Priority.LOW, 40, null);
        seed(ira, kunal, "Geyser trips the MCB", "The main switch trips a few minutes after the geyser is turned on.",
                "Electrical", "Bathroom", Priority.HIGH, 26, null,
                step(Status.IN_PROGRESS, 4, "Heating element tested: faulty. Replacement ordered."));
        seed(ira, kunal, "Balcony door hinge is broken", "The top hinge snapped and the door drags on the floor.",
                "Carpentry", "Balcony", Priority.MEDIUM, 80, null,
                step(Status.ON_HOLD, 12, "Hinge set is out of stock. Supplier delivering Thursday."));
        seed(ira, kunal, "Wardrobe door off its track", "The sliding door keeps jumping off the rail.",
                "Carpentry", "Bedroom", Priority.LOW, 200, null,
                step(Status.IN_PROGRESS, 20, "Rail realigned."),
                step(Status.RESOLVED, 30, "Fixed and tested."));
    }

    private void seed(AppUser resident, AppUser tech, String title, String desc, String category, String location, Priority priority,
                      int ageHours, Integer visitInDays, Step... steps) {
        LocalDateTime created = LocalDateTime.now().minusHours(ageHours);
        MaintenanceRequest r = new MaintenanceRequest();
        r.setTitle(title); r.setDescription(desc); r.setCategory(category); r.setLocation(location); r.setPriority(priority);
        r.setResident(resident);
        r.setCreatedAt(created);
        r.setUpdatedAt(created);
        if (visitInDays != null) r.setPreferredVisitDate(LocalDate.now().plusDays(visitInDays));
        requests.saveAndFlush(r);
        history.save(new StatusHistory(r, null, Status.OPEN, "Request created", created, resident.getName(), Role.RESIDENT));
        Status current = Status.OPEN;
        for (Step s : steps) {
            LocalDateTime at = created.plusHours(s.afterHours());
            history.save(new StatusHistory(r, current, s.to(), s.note(), at, tech.getName(), Role.TECHNICIAN));
            current = s.to();
            r.setStatus(current);
            r.setUpdatedAt(at);
            if (current == Status.RESOLVED) r.setResolvedAt(at);
        }
        requests.save(r);
    }
}
