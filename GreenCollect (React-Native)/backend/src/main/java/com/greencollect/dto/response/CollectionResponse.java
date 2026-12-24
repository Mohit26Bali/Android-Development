package com.greencollect.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import com.greencollect.entity.CollectionRequest;
import com.greencollect.entity.CollectionStatus;
import com.greencollect.entity.Place;
import com.greencollect.entity.QuantityUnit;
import com.greencollect.entity.RepeatEvery;

/**
 * One pickup. details is null for anybody who has nothing to do with it, because it says where somebody lives.
 * totalKg is null until something was weighed. nextStatuses is what the person asking may do now.
 */
public record CollectionResponse(Long id, CollectionStatus status, List<Item> items, BigDecimal estimatedQuantity,
                                 QuantityUnit quantityUnit, LocalDate preferredDate, LocalDate scheduledDate, String area,
                                 boolean onPickupDay, RepeatEvery repeatEvery, int missedCount, BigDecimal totalKg,
                                 Instant createdAt, Instant collectedAt, List<CollectionStatus> nextStatuses,
                                 PrivateDetails details) {

    public record Item(Long categoryId, String code, String name, String color, BigDecimal quantity, BigDecimal weighedKg) {
    }

    public record PrivateDetails(String reference, String requesterName, String contact, String address,
                                 String instructions, String societyName, String collectorName, List<ItemNote> itemNotes,
                                 Place place) {
    }

    public record ItemNote(Long categoryId, String note) {
    }

    public static CollectionResponse from(CollectionRequest r, boolean showPrivate, List<CollectionStatus> next) {
        List<Item> items = r.getItems().stream().map(i -> new Item(i.getCategory().getId(), i.getCategory().getCode(),
                i.getCategory().getName(), i.getCategory().getColor(), i.getQuantity(), i.getWeighedKg())).toList();
        PrivateDetails details = !showPrivate ? null : new PrivateDetails(r.getReference(), r.getRequesterName(),
                r.getContact(), r.getAddress(), r.getInstructions(),
                r.getSociety() == null ? null : r.getSociety().getName(),
                r.getCollector() == null ? null : r.getCollector().getName(),
                r.getItems().stream().filter(i -> i.getNotes() != null)
                        .map(i -> new ItemNote(i.getCategory().getId(), i.getNotes())).toList(),
                r.getPlace());
        return new CollectionResponse(r.getId(), r.getStatus(), items, r.getEstimatedQuantity(), r.getQuantityUnit(),
                r.getPreferredDate(), r.getScheduledDate(), r.getArea(), r.getPickupDay() != null, r.getRepeatEvery(),
                r.getMissedCount(), r.totalKg(), r.getCreatedAt(), r.getCollectedAt(), next, details);
    }
}
