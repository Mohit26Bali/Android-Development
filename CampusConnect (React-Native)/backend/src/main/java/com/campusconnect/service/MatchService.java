package com.campusconnect.service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.campusconnect.dto.response.ItemResponse;
import com.campusconnect.dto.response.MatchResponse;
import com.campusconnect.entity.CampusLocation;
import com.campusconnect.entity.ItemCategory;
import com.campusconnect.entity.ItemStatus;
import com.campusconnect.entity.LostFoundItem;
import com.campusconnect.entity.ReportType;
import com.campusconnect.exception.InvalidFieldException;
import com.campusconnect.repository.ItemRepository;
import com.campusconnect.repository.LocationRepository;

/**
 * Finds lost and found posts that could be about the same thing. Plain rules, so every match can say why it is there.
 * Only public facts count: a match must not tell more than the listing does.
 */
@Service
@Transactional(readOnly = true)
public class MatchService {

    private static final int ENOUGH = 3;
    private static final int SHOWN = 5;
    private static final int DAYS = 30;

    private final ItemRepository items;
    private final LocationRepository locations;

    public MatchService(ItemRepository items, LocationRepository locations) {
        this.items = items;
        this.locations = locations;
    }

    /** The facts of a post, saved or still being written. */
    private record Facts(ReportType type, ItemCategory category, String name, String description, CampusLocation location,
                         LocalDate date, boolean limited) {
    }

    private record Scored(LostFoundItem item, int points, List<String> reasons) {
    }

    /** For a post that is still being written. */
    public List<MatchResponse> forDraft(ReportType type, ItemCategory category, Long locationId, LocalDate date, String name,
                                        String description) {
        CampusLocation location = locations.findById(locationId)
                .orElseThrow(() -> new InvalidFieldException("locationId", "Choose a place from the list"));
        return find(new Facts(type, category, name, description, location, date, false));
    }

    public List<MatchResponse> forItem(LostFoundItem i) {
        return i.getStatus() != ItemStatus.OPEN ? List.of() : find(new Facts(i.getReportType(), i.getCategory(), i.getItemName(),
                i.getDescription(), i.getLocation(), i.getEventDate(), i.isLimited()));
    }

    private List<MatchResponse> find(Facts f) {
        // Something is found after it was lost. One day of slack, because people are not sure of the day.
        LocalDate from = f.type() == ReportType.LOST ? f.date().minusDays(1) : f.date().minusDays(DAYS);
        LocalDate to = f.type() == ReportType.LOST ? f.date().plusDays(DAYS) : f.date().plusDays(1);
        Set<ItemCategory> categories = f.category() == ItemCategory.OTHER ? EnumSet.allOf(ItemCategory.class)
                : EnumSet.of(f.category(), ItemCategory.OTHER);
        return items.findCandidates(f.type().other(), categories, from, to, Limit.of(200)).stream()
                .map(i -> score(f, i)).filter(s -> s.points() >= ENOUGH)
                .sorted(Comparator.comparingInt(Scored::points).reversed()).limit(SHOWN)
                .map(s -> new MatchResponse(ItemResponse.open(s.item()), s.reasons())).toList();
    }

    private static Scored score(Facts f, LostFoundItem i) {
        List<String> reasons = new ArrayList<>();
        int points = 0;
        if (f.location().getId().equals(i.getLocation().getId())) {
            points += 2;
            reasons.add("Same place");
        } else if (f.location().getBuilding().equals(i.getLocation().getBuilding())) {
            points += 1;
            reasons.add("Same building");
        }
        long days = Math.abs(ChronoUnit.DAYS.between(f.date(), i.getEventDate()));
        points += days <= 2 ? 2 : days <= 7 ? 1 : 0;
        reasons.add(days == 0 ? "Same day" : days == 1 ? "One day apart" : days + " days apart");
        if (!f.limited() && !i.isLimited()) {
            Set<String> shared = Text.words(f.name(), f.description());
            shared.retainAll(Text.words(i.getItemName(), i.getDescription()));
            shared.removeAll(Text.words(f.category().label(), i.getCategory().label())); // both say "bottle": of course
            points += Math.min(4, 2 * shared.size());
            if (!shared.isEmpty()) {
                reasons.add(0, "Both say " + shared.stream().limit(3).collect(Collectors.joining(", ")));
            }
            // Different kinds of things need more than the same place and day
            if (shared.isEmpty() && f.category() != i.getCategory()) {
                points = 0;
            }
        } else if (f.category() != i.getCategory()) {
            points = 0;
        }
        return new Scored(i, points, reasons);
    }
}
