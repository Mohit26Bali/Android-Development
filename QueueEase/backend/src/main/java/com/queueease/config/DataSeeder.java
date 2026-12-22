package com.queueease.config;

import com.queueease.entity.*;
import com.queueease.repository.*;
import com.queueease.service.QueueService;
import com.queueease.service.SlotGenerator;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Random;
import java.util.UUID;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Seeds a believable city on an empty database: 10 providers across 7 categories, a rolling window of slots
 * (3 days back, 7 ahead), many slots already booked by "other customers", three demo accounts with their own
 * upcoming / past / cancelled bookings, and a live walk-in queue per provider.
 * Everything is relative to today so the demo always has free and taken slots.
 */
@Component
public class DataSeeder implements CommandLineRunner {
    private final ServiceProviderRepository providers;
    private final ServiceSlotRepository slots;
    private final BookingRepository bookings;
    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final SlotGenerator generator;
    private final QueueService queue;
    private final Random random = new Random(42); // fixed seed = the same demo every time
    private int refSeq = 0; // seeded references are QE-S00001, QE-S00002, ...

    public DataSeeder(ServiceProviderRepository providers, ServiceSlotRepository slots, BookingRepository bookings,
                      AppUserRepository users, PasswordEncoder encoder, SlotGenerator generator, QueueService queue) {
        this.providers = providers;
        this.slots = slots;
        this.bookings = bookings;
        this.users = users;
        this.encoder = encoder;
        this.generator = generator;
        this.queue = queue;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (providers.count() > 0) {
            generator.ensure(0, 7); // existing DB: just top up the rolling window
            return;
        }
        seedProviders();
        generator.ensure(3, 7);
        List<AppUser> demo = seedUsers();
        seedBookings(demo);
        providers.findAll().forEach(p -> queue.ensureState(p.getId()));
    }

    private void seedProviders() {
        //                   name, category, description, area, address, rating, reviews, fee, slotMin, perCustomerMin, open, close, photo
        providers.saveAll(List.of(
            new ServiceProvider("Lotus Glow Salon", "Salon", "Haircuts, colour, skin and bridal grooming by senior stylists. Hygienic stations, organic products and no pressure to upsell.",
                "Koregaon Park", "Shop 4, North Main Road, Koregaon Park, Pune", 4.7, 312, 600, 45, 25, 10, 20, "lotus-glow-salon"),
            new ServiceProvider("Zen Nail Studio", "Salon", "Gel and acrylic nails, spa manicures and nail art. Single-use tools for every guest, calm music, comfy chairs.",
                "Baner", "2nd Floor, Orchid Plaza, Baner Road, Pune", 4.6, 148, 450, 60, 30, 11, 20, "zen-nail-studio"),
            new ServiceProvider("Henna House", "Salon", "Traditional and Arabic mehendi for weddings, festivals and everyday. Natural henna paste, stains dark in a day.",
                "Camp", "14, East Street, Camp, Pune", 4.8, 95, 300, 30, 20, 11, 19, "henna-house"),
            new ServiceProvider("Nawab Cuts Barbershop", "Barber", "Classic and modern cuts, beard design and hot-towel shaves. Walk in or book. Quick, clean and always on time.",
                "Aundh", "Shop 9, ITI Road, Aundh, Pune", 4.5, 521, 250, 30, 15, 10, 21, "nawab-cuts"),
            new ServiceProvider("ByteBench Laptop Repair", "Repair", "Screen, battery, keyboard and motherboard repairs for all brands. Free diagnosis with a written estimate before any work starts.",
                "Kothrud", "Unit 6, Karve Road, Kothrud, Pune", 4.4, 203, 399, 30, 20, 10, 19, "bytebench"),
            new ServiceProvider("PhoneDoc Mobile Repair", "Repair", "Same-day screen and battery replacement for Android and iPhone, with a 90-day warranty on parts.",
                "Viman Nagar", "Ground Floor, Phoenix Road, Viman Nagar, Pune", 4.6, 389, 199, 30, 15, 10, 20, "phonedoc"),
            new ServiceProvider("Needle & Thread Tailors", "Tailoring", "Alterations, blouse stitching, suits and sherwanis. Measurements taken by the master tailor himself.",
                "Deccan", "Lane 5, FC Road, Deccan Gymkhana, Pune", 4.7, 267, 350, 30, 20, 10, 19, "needle-thread"),
            new ServiceProvider("Spoke & Spark Cycle Works", "Cycles", "Tune-ups, puncture repair, gear and brake service for road, mountain and kids' cycles. Pickup on request.",
                "Kothrud", "Opp. Mahatma Society, Paud Road, Kothrud, Pune", 4.5, 112, 299, 45, 25, 9, 18, "spoke-spark"),
            new ServiceProvider("Paws Parlour Pet Grooming", "Pet Care", "Bath, trim and spa for dogs and cats by certified groomers. Gentle handling, anxious pets welcome.",
                "Kalyani Nagar", "Plot 21, Lane 7, Kalyani Nagar, Pune", 4.9, 176, 800, 60, 40, 10, 19, "paws-parlour"),
            new ServiceProvider("Click Corner Photo Studio", "Photography", "Passport and visa photos in minutes, plus portraits and small family shoots with professional lighting.",
                "Hinjewadi", "Shop 11, Phase 1 Market, Hinjewadi, Pune", 4.3, 87, 500, 30, 15, 10, 20, "click-corner")));
    }

    /** Three demo customers (password Queue@123) plus a hidden "other customers" account that owns background bookings. */
    private List<AppUser> seedUsers() {
        String hash = encoder.encode("Queue@123");
        List<AppUser> demo = users.saveAll(List.of(
            new AppUser("Rohan Deshmukh", "9811100001", hash),
            new AppUser("Sana Qureshi", "9811100002", hash),
            new AppUser("Vikram Rathod", "9811100003", hash)));
        // Unusable password (random UUID hashed): nobody can log in as this account.
        users.save(new AppUser("Other customers", "9000000000", encoder.encode(UUID.randomUUID().toString())));
        return demo;
    }

    private void seedBookings(List<AppUser> demo) {
        AppUser others = users.findByMobile("9000000000").orElseThrow();
        LocalDateTime now = LocalDateTime.now();
        // ~35% of future slots are already taken by other people, so every provider shows a mix of free and booked.
        for (ServiceSlot s : slots.findAll()) {
            if (s.getStartTime().isAfter(now) && random.nextDouble() < .35) book(others, s, "Booked via phone");
        }
        ServiceProvider bytebench = byName("ByteBench Laptop Repair"), nawab = byName("Nawab Cuts Barbershop"), lotus = byName("Lotus Glow Salon");
        AppUser rohan = demo.get(0);
        // Rohan: one upcoming (tomorrow), one completed (past), one cancelled. Gives every "My tickets" tab something to show.
        ServiceSlot upcoming = freeSlot(bytebench, now.plusDays(1).withHour(11).withMinute(0).withSecond(0).withNano(0));
        book(rohan, upcoming, "Laptop screen flickers, please check display cable");
        ServiceSlot past = anySlot(nawab, now.minusDays(2).withHour(10).withMinute(0).withSecond(0).withNano(0));
        if (past != null) { releaseIfBooked(past); book(rohan, past, null); }
        ServiceSlot cancelled = freeSlot(lotus, now.plusDays(2).withHour(10).withMinute(45).withSecond(0).withNano(0));
        Booking cb = book(rohan, cancelled, "Haircut + beard trim");
        cb.setStatus(Booking.Status.CANCELLED);
        cb.setActiveSlotId(null);
        cb.setCancelledAt(now.minusHours(5));
        cancelled.setStatus(ServiceSlot.Status.AVAILABLE);
        bookings.save(cb);
    }

    private Booking book(AppUser user, ServiceSlot slot, String note) {
        Booking b = new Booking();
        // Real references use only A-Z (no O/I) and 2-9; seeded ones contain 0/1 so they can never collide with a real one.
        b.setReference(String.format("QE-S%05d", ++refSeq));
        b.setProvider(slot.getProvider());
        b.setSlot(slot);
        b.setActiveSlotId(slot.getId());
        b.setUser(user);
        b.setCustomerName(user.getName());
        b.setMobile(user.getMobile());
        b.setNote(note);
        b.setCreatedAt(LocalDateTime.now().minusDays(1 + random.nextInt(3)));
        slot.setStatus(ServiceSlot.Status.BOOKED);
        slots.save(slot);
        return bookings.save(b);
    }

    private ServiceProvider byName(String name) { return providers.findAll().stream().filter(p -> p.getName().equals(name)).findFirst().orElseThrow(); }

    /** The slot at exactly `start` for the provider, forced free (unbooking a seeded background booking if needed). */
    private ServiceSlot freeSlot(ServiceProvider p, LocalDateTime start) {
        ServiceSlot s = anySlot(p, start);
        releaseIfBooked(s);
        return s;
    }

    private ServiceSlot anySlot(ServiceProvider p, LocalDateTime start) {
        return slots.findByProviderIdAndStartTimeGreaterThanEqualAndStartTimeLessThanOrderByStartTimeAsc(p.getId(), start, start.plusMinutes(1)).stream().findFirst().orElse(null);
    }

    private void releaseIfBooked(ServiceSlot s) {
        if (s == null || s.getStatus() != ServiceSlot.Status.BOOKED) return;
        bookings.findAll().stream().filter(b -> b.getSlot().getId().equals(s.getId()) && b.getStatus() == Booking.Status.BOOKED)
                .forEach(b -> { b.setStatus(Booking.Status.CANCELLED); b.setActiveSlotId(null); bookings.save(b); });
        s.setStatus(ServiceSlot.Status.AVAILABLE);
        slots.save(s);
    }
}
