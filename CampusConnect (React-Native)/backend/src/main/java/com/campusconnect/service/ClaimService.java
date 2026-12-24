package com.campusconnect.service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

import org.springframework.data.domain.Limit;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.campusconnect.dto.request.ClaimRequest;
import com.campusconnect.dto.response.ClaimResponse;
import com.campusconnect.dto.response.ClaimedResponse;
import com.campusconnect.dto.response.DeskResponse;
import com.campusconnect.dto.response.ItemResponse;
import com.campusconnect.entity.AppUser;
import com.campusconnect.entity.Claim;
import com.campusconnect.entity.ClaimStatus;
import com.campusconnect.entity.ItemStatus;
import com.campusconnect.entity.LostFoundItem;
import com.campusconnect.entity.ReportType;
import com.campusconnect.exception.InvalidFieldException;
import com.campusconnect.repository.ClaimRepository;
import com.campusconnect.repository.ItemRepository;

/** Claims, from sending one to handing the item over. */
@Service
@Transactional(isolation = Isolation.READ_COMMITTED)
public class ClaimService {

    private static final Limit MAX_LISTED = Limit.of(100);
    static final int LONG_DAYS = 30;

    private final ClaimRepository claims;
    private final ItemRepository items;
    private final AccountService accounts;
    private final PhotoService photos;
    private final Keys keys;
    private final Clock clock;

    public ClaimService(ClaimRepository claims, ItemRepository items, AccountService accounts, PhotoService photos, Keys keys,
                        Clock clock) {
        this.claims = claims;
        this.items = items;
        this.accounts = accounts;
        this.photos = photos;
        this.keys = keys;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Optional<ClaimedResponse> alreadySent(Long userId, String clientKey) {
        return clientKey == null ? Optional.empty() : claims.findByClientKey(clientKey)
                .filter(c -> Objects.equals(c.getClaimant() == null ? null : c.getClaimant().getId(), userId)).map(ClaimService::answer);
    }

    public ClaimedResponse submit(Long userId, Long itemId, ClaimRequest r) {
        AppUser user = accounts.find(userId);
        LostFoundItem item = items.lockById(itemId).orElseThrow(ItemService::notFound);
        if (item.getReportType() != ReportType.FOUND) {
            throw conflict("This was reported as lost, so there is nothing to claim yet.");
        }
        if (item.getStatus() != ItemStatus.OPEN) {
            throw conflict("This item has already gone back to somebody.");
        }
        if (ItemService.isReporter(item, user)) {
            throw conflict("You reported this item yourself.");
        }
        String name = required("claimantName", ItemService.name(r.claimantName(), user), "Enter your name");
        String contact = required("contact", ItemService.contact(r.contact(), user), "Enter a phone number for the desk")
                .replaceAll("[ -]", "");
        // One try each, so nobody can keep guessing the private detail
        if (user != null ? claims.existsByItemIdAndClaimantId(itemId, user.getId()) : claims.existsByItemIdAndContact(itemId, contact)) {
            throw conflict("You already claimed this item. If you have more to say, go to the desk.");
        }
        Claim claim = claims.save(new Claim(keys.reference("CL"), item, user, ownLostPost(r.lostReference()), name, contact,
                r.identifyingDetails().trim(), r.clientKey(), clock.instant()));
        return answer(claim);
    }

    private LostFoundItem ownLostPost(String reference) {
        return Text.orNull(reference) == null ? null : items.findByReference(Keys.clean(reference))
                .filter(i -> i.getReportType() == ReportType.LOST && i.getStatus() == ItemStatus.OPEN)
                .orElseThrow(() -> new InvalidFieldException("lostReference", "This is not an open post about a lost item"));
    }

    private static ClaimedResponse answer(Claim c) {
        return new ClaimedResponse("Sent. The desk compares your answer with what the finder told us.", c.getReference(),
                ClaimResponse.forClaimant(c));
    }

    @Transactional(readOnly = true)
    public List<ClaimResponse> mine(Long userId) {
        return claims.findMine(userId).stream().map(ClaimResponse::forClaimant).toList();
    }

    @Transactional(readOnly = true)
    public ClaimResponse byReference(String reference) {
        return claims.findByReference(Keys.clean(reference)).filter(c -> c.getClaimant() == null).map(ClaimResponse::forClaimant)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No claim with this reference"));
    }

    @Transactional(readOnly = true)
    public List<ClaimResponse> forItem(Long staffId, Long itemId) {
        if (!items.existsById(itemId)) {
            throw ItemService.notFound();
        }
        return claims.findByItemIdOrderByCreatedAt(itemId).stream().map(c -> desk(c, staffId)).toList();
    }

    @Transactional(readOnly = true)
    public DeskResponse desk(Long staffId) {
        LocalDate old = LocalDate.now(clock).minusDays(LONG_DAYS);
        List<LostFoundItem> attention = items.findForDesk(old, MAX_LISTED);
        return new DeskResponse(
                claims.findOpen(ClaimStatus.SUBMITTED, MAX_LISTED).stream().map(c -> desk(c, staffId)).toList(),
                claims.findOpen(ClaimStatus.APPROVED, MAX_LISTED).stream().map(c -> desk(c, staffId)).toList(),
                attention.stream().filter(i -> i.getReceivedAt() == null).map(ItemResponse::forDesk).toList(),
                attention.stream().filter(i -> i.getReceivedAt() != null).map(ItemResponse::forDesk).toList());
    }

    /** Approving gives the item to this person: it becomes RETURNED and every other claim is rejected. */
    public ClaimResponse review(Long staffId, Long claimId, ClaimStatus to, String note) {
        AppUser staff = accounts.require(staffId);
        LostFoundItem item = lockItemOf(claimId);
        Claim claim = claims.findById(claimId).orElseThrow(ClaimService::notFound);
        if (to == ClaimStatus.SUBMITTED) {
            throw new InvalidFieldException("status", "Choose APPROVED or REJECTED");
        }
        if (isBy(claim, staffId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This is your own claim. A colleague has to decide.");
        }
        if (claim.getStatus() != ClaimStatus.SUBMITTED) {
            throw conflict("Somebody already decided about this claim.");
        }
        Instant now = clock.instant();
        if (to == ClaimStatus.REJECTED) {
            claim.reject(staff, Text.orNull(note), now);
            return desk(claim, staffId);
        }
        if (item.getStatus() != ItemStatus.OPEN) {
            throw conflict("This item has already gone back to somebody.");
        }
        claim.approve(staff, Text.orNull(note), keys.pickupCode(), now);
        item.setStatus(ItemStatus.RETURNED);
        claims.findByItemIdAndStatus(item.getId(), ClaimStatus.SUBMITTED).stream().filter(c -> !c.getId().equals(claimId))
                .forEach(c -> c.reject(null, "The item went to somebody else. If you think that is wrong, go to the desk.", now));
        if (claim.getLostItem() != null && claim.getLostItem().getStatus() == ItemStatus.OPEN) {
            claim.getLostItem().setStatus(ItemStatus.RETURNED);
        }
        return desk(claim, staffId);
    }

    /** At the desk: the claimant shows the code, the item changes hands, and its photo is deleted. */
    public ClaimResponse handOver(Long staffId, Long claimId, String code) {
        LostFoundItem item = lockItemOf(claimId);
        Claim claim = claims.findById(claimId).orElseThrow(ClaimService::notFound);
        if (isBy(claim, staffId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This is your own claim. A colleague has to hand it over.");
        }
        if (claim.getStatus() != ClaimStatus.APPROVED) {
            throw conflict("This claim was not approved.");
        }
        if (claim.getHandedOverAt() != null) {
            throw conflict("This item was already picked up.");
        }
        if (!claim.getPickupCode().equals(code.replaceAll("\\s", ""))) {
            throw new InvalidFieldException("code", "This code does not belong to this item");
        }
        claim.handOver(clock.instant());
        item.received(clock.instant());
        photos.delete(item);
        return desk(claim, staffId);
    }

    private LostFoundItem lockItemOf(Long claimId) {
        return items.lockById(claims.findItemId(claimId).orElseThrow(ClaimService::notFound)).orElseThrow(ItemService::notFound);
    }

    private static ClaimResponse desk(Claim c, Long staffId) {
        return ClaimResponse.forDesk(c, isBy(c, staffId));
    }

    private static boolean isBy(Claim c, Long userId) {
        return c.getClaimant() != null && c.getClaimant().getId().equals(userId);
    }

    private static String required(String field, String value, String message) {
        if (value == null) {
            throw new InvalidFieldException(field, message);
        }
        return value;
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Claim not found");
    }
}
