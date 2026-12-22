package com.queueease.service;

import com.queueease.dto.*;
import com.queueease.entity.*;
import com.queueease.exception.*;
import com.queueease.repository.*;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class BookingService {
    // No 0/O/1/I so a reference read aloud over the phone is never ambiguous.
    private static final String REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private final SecureRandom random = new SecureRandom();

    private final BookingRepository bookings;
    private final ServiceSlotRepository slots;
    private final AppUserRepository users;

    public BookingService(BookingRepository bookings, ServiceSlotRepository slots, AppUserRepository users) {
        this.bookings = bookings;
        this.slots = slots;
        this.users = users;
    }

    /**
     * Books a slot. Rules, in order:
     *  1. slot exists and belongs to the chosen provider (400 otherwise)
     *  2. slot start is in the future (400)
     *  3. slot is still AVAILABLE (409). The slot row is LOCKED first (SELECT ... FOR UPDATE), so two people
     *     tapping "Book" at the same moment are processed one after the other and the second one gets 409.
     * The DB unique key on Booking.activeSlotId is the final safety net behind this check.
     */
    public BookingResponse create(Long userId, BookingRequest r) {
        ServiceSlot slot = slots.findByIdForUpdate(r.slotId()).orElseThrow(() -> new NotFoundException("Slot " + r.slotId() + " not found"));
        if (!slot.getProvider().getId().equals(r.providerId())) throw new BadRequestException("This slot does not belong to the selected provider");
        if (!slot.getProvider().isActive()) throw new NotFoundException("Provider is not available");
        LocalDateTime now = LocalDateTime.now();
        if (!slot.getStartTime().isAfter(now)) throw new BadRequestException("That time has already passed. Please pick a later slot.");
        if (slot.getStatus() != ServiceSlot.Status.AVAILABLE) throw new ConflictException("That slot was just taken. Please pick another time.");

        Booking b = new Booking();
        b.setReference(newReference());
        b.setProvider(slot.getProvider());
        b.setSlot(slot);
        b.setActiveSlotId(slot.getId()); // unique while BOOKED, null after cancel (see Booking.java)
        b.setUser(users.getReferenceById(userId));
        b.setCustomerName(r.customerName().trim());
        b.setMobile(r.mobile());
        b.setNote(r.note() == null || r.note().isBlank() ? null : r.note().trim());
        slot.setStatus(ServiceSlot.Status.BOOKED);
        return BookingResponse.of(bookings.saveAndFlush(b), now);
    }

    @Transactional(readOnly = true)
    public BookingResponse get(Long userId, Long id) { return BookingResponse.of(owned(userId, id), LocalDateTime.now()); }

    /**
     * The signed-in customer's bookings, soonest first. `mobile` (from the brief's GET /api/bookings?mobile=) may only
     * be the caller's own number: nobody can read another customer's bookings.
     */
    @Transactional(readOnly = true)
    public List<BookingResponse> list(Long userId, String mobile) {
        AppUser me = users.findById(userId).orElseThrow(() -> new UnauthorizedException("Account no longer exists"));
        if (mobile != null && !mobile.isBlank() && !mobile.equals(me.getMobile())) throw new ForbiddenException("You can only view your own bookings");
        LocalDateTime now = LocalDateTime.now();
        return bookings.findByUserIdOrderBySlotStartTimeAsc(userId).stream().map(b -> BookingResponse.of(b, now)).toList();
    }

    /**
     * Cancels a BOOKED appointment that has not started yet and releases the slot so others can book it.
     * Repeat cancellation is consistent: it always returns 409 "already cancelled".
     */
    public BookingResponse cancel(Long userId, Long id) {
        Booking b = owned(userId, id);
        if (b.getStatus() == Booking.Status.CANCELLED) throw new ConflictException("This booking is already cancelled");
        LocalDateTime now = LocalDateTime.now();
        ServiceSlot slot = slots.findByIdForUpdate(b.getSlot().getId()).orElseThrow();
        if (!slot.getStartTime().isAfter(now)) throw new ConflictException("This appointment has already started, so it cannot be cancelled");
        b.setStatus(Booking.Status.CANCELLED);
        b.setCancelledAt(now);
        b.setActiveSlotId(null); // frees the unique key so the slot can be booked again
        slot.setStatus(ServiceSlot.Status.AVAILABLE);
        return BookingResponse.of(b, now);
    }

    /** Another customer's booking is reported as "not found", never "forbidden", so ids cannot be probed. */
    private Booking owned(Long userId, Long id) {
        return bookings.findById(id).filter(b -> b.getUser().getId().equals(userId))
                .orElseThrow(() -> new NotFoundException("Booking " + id + " not found"));
    }

    private String newReference() {
        String ref;
        do {
            StringBuilder sb = new StringBuilder("QE-");
            for (int i = 0; i < 6; i++) sb.append(REF_CHARS.charAt(random.nextInt(REF_CHARS.length())));
            ref = sb.toString();
        } while (bookings.existsByReference(ref));
        return ref;
    }
}
