package com.fixit.service;

import com.fixit.dto.*;
import com.fixit.entity.*;
import com.fixit.exception.*;
import com.fixit.repository.*;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The heart of FixIt. Authorization rules (enforced HERE, never trusted to the app):
 *  - residents create requests and can only ever see their OWN (someone else's id is reported as 404)
 *  - only a TECHNICIAN may change status; technicians see every request
 * Business rules: new requests always start OPEN; status changes follow the Status state machine; every change writes a
 * history row with who/when/note.
 */
@Service
@Transactional
public class RequestService {
    private final MaintenanceRequestRepository requests;
    private final StatusHistoryRepository history;
    private final AppUserRepository users;

    public RequestService(MaintenanceRequestRepository requests, StatusHistoryRepository history, AppUserRepository users) {
        this.requests = requests;
        this.history = history;
        this.users = users;
    }

    public RequestResponse create(Caller caller, CreateRequest dto) {
        if (caller.isTechnician()) throw new ForbiddenException("Switch to resident mode to report an issue");
        AppUser resident = users.findById(caller.userId()).orElseThrow(() -> new UnauthorizedException("Account no longer exists"));
        MaintenanceRequest r = new MaintenanceRequest();
        r.setTitle(dto.title().trim());
        r.setDescription(dto.description().trim());
        r.setCategory(dto.category());
        r.setLocation(dto.location().trim());
        r.setPriority(Priority.valueOf(dto.priority()));
        r.setPreferredVisitDate(dto.preferredVisitDate());
        r.setStatus(Status.OPEN); // ALWAYS OPEN: the client has no say
        r.setResident(resident);
        requests.saveAndFlush(r);
        history.save(new StatusHistory(r, null, Status.OPEN, "Request created", r.getCreatedAt(), resident.getName(), Role.RESIDENT));
        return RequestResponse.of(r, LocalDateTime.now());
    }

    @Transactional(readOnly = true)
    public List<RequestResponse> list(Caller caller, Status status, Priority priority, String q) {
        String like = q == null || q.isBlank() ? null : "%" + q.trim().toLowerCase() + "%";
        LocalDateTime now = LocalDateTime.now();
        return requests.search(scope(caller), status, priority, like).stream().map(r -> RequestResponse.of(r, now)).toList();
    }

    @Transactional(readOnly = true)
    public RequestResponse get(Caller caller, Long id) { return RequestResponse.of(visible(caller, id), LocalDateTime.now()); }

    @Transactional(readOnly = true)
    public List<HistoryResponse> history(Caller caller, Long id) {
        visible(caller, id); // same access rule as the request itself
        return history.findByRequestIdOrderByChangedAtAscIdAsc(id).stream().map(HistoryResponse::of).toList();
    }

    /**
     * Technician-only status change. 400 when the move is not allowed by the state machine, with a message that says what IS allowed.
     */
    public RequestResponse updateStatus(Caller caller, Long id, StatusUpdateRequest dto) {
        if (!caller.isTechnician()) throw new ForbiddenException("Only technicians can update a request's status");
        MaintenanceRequest r = requests.findById(id).orElseThrow(() -> new NotFoundException("Request " + id + " not found"));
        Status target = Status.valueOf(dto.status());
        Status current = r.getStatus();
        if (current == target) throw new BadRequestException("Request is already " + current);
        if (!current.canMoveTo(target)) {
            String allowed = current.next().isEmpty() ? "none, " + current + " is final"
                    : current.next().stream().map(Enum::name).collect(Collectors.joining(" or "));
            throw new BadRequestException("Cannot move from " + current + " to " + target + ". Allowed: " + allowed);
        }
        AppUser tech = users.findById(caller.userId()).orElseThrow(() -> new UnauthorizedException("Account no longer exists"));
        LocalDateTime now = LocalDateTime.now();
        r.setStatus(target);
        r.setUpdatedAt(now);
        if (target == Status.RESOLVED) r.setResolvedAt(now);
        String note = dto.note() == null || dto.note().isBlank() ? null : dto.note().trim();
        history.save(new StatusHistory(r, current, target, note, now, tech.getName(), Role.TECHNICIAN));
        return RequestResponse.of(r, now);
    }

    @Transactional(readOnly = true)
    public SummaryResponse summary(Caller caller) {
        LocalDateTime now = LocalDateTime.now();
        List<RequestResponse> all = requests.search(scope(caller), null, null, null).stream().map(r -> RequestResponse.of(r, now)).toList();
        long open = all.stream().filter(r -> r.status().equals("OPEN")).count();
        long prog = all.stream().filter(r -> r.status().equals("IN_PROGRESS")).count();
        long hold = all.stream().filter(r -> r.status().equals("ON_HOLD")).count();
        long done = all.stream().filter(r -> r.status().equals("RESOLVED")).count();
        long urgent = all.stream().filter(r -> r.priority().equals("HIGH") && !r.status().equals("RESOLVED")).count();
        long breached = all.stream().filter(r -> r.slaBreached() && !r.status().equals("RESOLVED")).count();
        long week = all.stream().filter(r -> r.resolvedAt() != null && r.resolvedAt().isAfter(now.minusDays(7))).count();
        return new SummaryResponse(open, prog, hold, done, all.size(), urgent, breached, week);
    }

    /** null = no restriction (technician); otherwise only this resident's requests. */
    private Long scope(Caller caller) { return caller.isTechnician() ? null : caller.userId(); }

    private MaintenanceRequest visible(Caller caller, Long id) {
        // A resident asking for another resident's request gets 404, never 403, so ids cannot be probed.
        return requests.findById(id)
                .filter(r -> caller.isTechnician() || r.getResident().getId().equals(caller.userId()))
                .orElseThrow(() -> new NotFoundException("Request " + id + " not found"));
    }
}
