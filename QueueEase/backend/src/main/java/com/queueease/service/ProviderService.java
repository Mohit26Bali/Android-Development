package com.queueease.service;

import com.queueease.dto.*;
import com.queueease.entity.*;
import com.queueease.exception.*;
import com.queueease.repository.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.TreeSet;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional // not read-only: listing providers may lazily create today's queue counters
public class ProviderService {
    /** How far ahead a customer may browse slots (today + 13 days). */
    public static final int MAX_DAYS_AHEAD = 13;

    private final ServiceProviderRepository providers;
    private final ServiceSlotRepository slots;
    private final QueueService queue;

    public ProviderService(ServiceProviderRepository providers, ServiceSlotRepository slots, QueueService queue) {
        this.providers = providers;
        this.slots = slots;
        this.queue = queue;
    }

    public List<ProviderResponse> list(String category) {
        List<ServiceProvider> list = category == null || category.isBlank() || category.equalsIgnoreCase("all")
                ? providers.findByActiveTrueOrderByNameAsc()
                : providers.findByActiveTrueAndCategoryIgnoreCaseOrderByNameAsc(category.trim());
        return list.stream().map(this::toResponse).toList();
    }

    public ProviderResponse get(Long id) { return toResponse(find(id)); }

    public List<String> categories() {
        return new TreeSet<>(providers.findByActiveTrueOrderByNameAsc().stream().map(ServiceProvider::getCategory).toList()).stream().toList();
    }

    /** Slots for one day. States: AVAILABLE, BOOKED, PASSED (already started today). */
    public List<SlotResponse> slots(Long providerId, LocalDate date) {
        find(providerId);
        LocalDate today = LocalDate.now();
        if (date.isBefore(today)) throw new BadRequestException("Pick today or a future date");
        if (date.isAfter(today.plusDays(MAX_DAYS_AHEAD))) throw new BadRequestException("Bookings open up to " + MAX_DAYS_AHEAD + " days ahead");
        LocalDateTime now = LocalDateTime.now();
        return slots.findByProviderIdAndStartTimeGreaterThanEqualAndStartTimeLessThanOrderByStartTimeAsc(
                providerId, date.atStartOfDay(), date.plusDays(1).atStartOfDay()).stream().map(s -> SlotResponse.of(s, now)).toList();
    }

    private ProviderResponse toResponse(ServiceProvider p) {
        LocalDateTime next = slots.findFirstByProviderIdAndStatusAndStartTimeAfterOrderByStartTimeAsc(p.getId(), ServiceSlot.Status.AVAILABLE, LocalDateTime.now())
                .map(ServiceSlot::getStartTime).orElse(null);
        return ProviderResponse.of(p, next, queue.waiting(p.getId()));
    }

    private ServiceProvider find(Long id) {
        return providers.findById(id).filter(ServiceProvider::isActive).orElseThrow(() -> new NotFoundException("Provider " + id + " not found"));
    }
}
