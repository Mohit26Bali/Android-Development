package com.campusconnect.service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.data.domain.Limit;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.campusconnect.dto.request.ReportRequest;
import com.campusconnect.dto.response.ItemDetailsResponse;
import com.campusconnect.dto.response.ItemResponse;
import com.campusconnect.dto.response.ReportedResponse;
import com.campusconnect.entity.AppUser;
import com.campusconnect.entity.CampusLocation;
import com.campusconnect.entity.ClaimStatus;
import com.campusconnect.entity.ItemCategory;
import com.campusconnect.entity.ItemStatus;
import com.campusconnect.entity.LostFoundItem;
import com.campusconnect.entity.ReportType;
import com.campusconnect.entity.Role;
import com.campusconnect.exception.InvalidFieldException;
import com.campusconnect.repository.ClaimRepository;
import com.campusconnect.repository.ItemRepository;
import com.campusconnect.repository.LocationRepository;

@Service
public class ItemService {

    private static final Limit MAX_LISTED = Limit.of(200);
    private static final Set<ItemCategory> SENSITIVE = Arrays.stream(ItemCategory.values()).filter(ItemCategory::sensitive)
            .collect(Collectors.toSet());

    private final ItemRepository items;
    private final ClaimRepository claims;
    private final LocationRepository locations;
    private final AccountService accounts;
    private final MatchService matches;
    private final PhotoService photos;
    private final Keys keys;
    private final Clock clock;

    public ItemService(ItemRepository items, ClaimRepository claims, LocationRepository locations, AccountService accounts,
                       MatchService matches, PhotoService photos, Keys keys, Clock clock) {
        this.items = items;
        this.claims = claims;
        this.locations = locations;
        this.accounts = accounts;
        this.matches = matches;
        this.photos = photos;
        this.keys = keys;
        this.clock = clock;
    }

    /** The board is the same for everybody: only what is public. */
    @Transactional(readOnly = true)
    public List<ItemResponse> list(ReportType type, ItemCategory category, ItemStatus status, Long locationId, String search) {
        String text = Text.orNull(search);
        // % and _ mean something to the database; here they are just characters
        String words = text == null ? null : "%" + text.replaceAll("([!%_])", "!$1") + "%";
        return items.search(type, category, status, locationId, words, SENSITIVE, MAX_LISTED).stream().map(ItemResponse::open).toList();
    }

    @Transactional(readOnly = true)
    public List<ItemResponse> mine(Long userId) {
        return items.findMine(userId).stream().map(ItemResponse::forReporter).toList();
    }

    @Transactional(readOnly = true)
    public ItemDetailsResponse details(Long userId, Long id) {
        return details(items.findById(id).orElseThrow(ItemService::notFound), accounts.find(userId), false);
    }

    /** How a guest finds a post again. A post made with an account is only found through that account. */
    @Transactional(readOnly = true)
    public ItemDetailsResponse byReference(String reference) {
        return details(items.findByReference(Keys.clean(reference)).filter(i -> i.getReporter() == null)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No post with this reference")), null, true);
    }

    private ItemDetailsResponse details(LostFoundItem i, AppUser user, boolean hasReference) {
        boolean reporter = hasReference || isReporter(i, user);
        boolean staff = isStaff(user);
        if (i.getStatus() == ItemStatus.WITHDRAWN && !reporter && !staff) {
            throw notFound();
        }
        boolean open = i.getStatus() == ItemStatus.OPEN;
        boolean canClaim = open && i.getReportType() == ReportType.FOUND && !reporter
                && (user == null || !claims.existsByItemIdAndClaimantId(i.getId(), user.getId()));
        ItemResponse item = reporter ? ItemResponse.forReporter(i) : staff ? ItemResponse.forDesk(i) : ItemResponse.open(i);
        return new ItemDetailsResponse(item, canClaim, open && (reporter || staff), matches.forItem(i));
    }

    /** A report this phone already sent with the same key, so a retry does not create a second one. */
    @Transactional(readOnly = true)
    public Optional<ReportedResponse> alreadySent(Long userId, String clientKey) {
        return clientKey == null ? Optional.empty() : items.findByClientKey(clientKey)
                .filter(i -> Objects.equals(i.getReporter() == null ? null : i.getReporter().getId(), userId)).map(this::answer);
    }

    @Transactional
    public ReportedResponse report(Long userId, ReportRequest r) {
        AppUser user = accounts.find(userId);
        LocalDate today = LocalDate.now(clock);
        if (r.eventDate().isAfter(today)) {
            throw new InvalidFieldException("eventDate", "This date is still to come");
        }
        if (r.eventDate().isBefore(today.minusYears(1))) {
            throw new InvalidFieldException("eventDate", "Choose a date in the last year");
        }
        CampusLocation location = locations.findById(r.locationId()).filter(CampusLocation::isActive)
                .orElseThrow(() -> new InvalidFieldException("locationId", "Choose a place from the list"));
        boolean found = r.reportType() == ReportType.FOUND;
        String question = Text.orNull(r.question());
        String secret = Text.orNull(r.privateDetail());
        if (!found && secret != null) {
            throw new InvalidFieldException("privateDetail", "Only for something you found");
        }
        // The listing of a sensitive item is hidden anyway, but its question never is
        if (secret != null && Text.givesAway(secret, r.category().sensitive() ? null : r.itemName(),
                r.category().sensitive() ? null : r.description(), question)) {
            throw new InvalidFieldException("privateDetail", "The listing already says this. Choose something it does not mention.");
        }
        LostFoundItem item = items.save(new LostFoundItem(keys.reference("LF"), user, name(r.reporterName(), user),
                contact(r.contact(), user), r.reportType(), r.category(), r.itemName().trim(), Text.orNull(r.description()), location,
                r.eventDate(), !found ? null : question == null ? r.category().question() : question, secret, r.clientKey(),
                clock.instant()));
        if (found && isStaff(user)) {
            item.received(clock.instant()); // reported at the desk, so it is already there
        }
        return answer(item);
    }

    private ReportedResponse answer(LostFoundItem i) {
        String message = i.getReportType() == ReportType.FOUND ? i.getReceivedAt() != null ? "Posted. It is at the desk."
                : "Thank you. Please hand it in at the lost and found desk."
                : "Posted. Look here again: matches appear as soon as something is found.";
        return new ReportedResponse(message, i.getReference(), ItemResponse.forReporter(i), matches.forItem(i));
    }

    /** Takes a post down. A lost thing that turned up counts as returned; a found one is withdrawn. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ItemDetailsResponse close(Long userId, Long id, String reference) {
        AppUser user = accounts.find(userId);
        LostFoundItem i = items.lockById(id).orElseThrow(ItemService::notFound);
        boolean hasReference = provesGuest(i, reference);
        if (!hasReference && !isReporter(i, user) && !isStaff(user)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the person who posted this, or the desk, can close it.");
        }
        if (i.getStatus() != ItemStatus.OPEN) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This post is already closed.");
        }
        if (!claims.findByItemIdAndStatus(id, ClaimStatus.SUBMITTED).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Somebody claimed this. The desk has to decide about that first.");
        }
        i.setStatus(i.getReportType() == ReportType.LOST ? ItemStatus.RETURNED : ItemStatus.WITHDRAWN);
        photos.delete(i);
        return details(i, user, hasReference);
    }

    /** The finder brought it to the desk. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ItemDetailsResponse receive(Long staffId, Long id) {
        LostFoundItem i = items.lockById(id).orElseThrow(ItemService::notFound);
        if (i.getReportType() != ReportType.FOUND || i.getStatus() == ItemStatus.WITHDRAWN) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only a found item can be handed in.");
        }
        i.received(clock.instant());
        return details(i, accounts.require(staffId), false);
    }

    static boolean provesGuest(LostFoundItem i, String reference) {
        return i.getReporter() == null && i.getReference().equals(Keys.clean(reference));
    }

    static boolean isReporter(LostFoundItem i, AppUser user) {
        return user != null && i.getReporter() != null && i.getReporter().getId().equals(user.getId());
    }

    static boolean isStaff(AppUser user) {
        return user != null && user.getRole() == Role.STAFF;
    }

    static String name(String given, AppUser user) {
        return Text.orNull(given) != null || user == null ? Text.orNull(given) : user.getName();
    }

    static String contact(String given, AppUser user) {
        return Text.orNull(given) != null || user == null ? Text.orNull(given) : user.getContact();
    }

    static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Item not found");
    }
}
