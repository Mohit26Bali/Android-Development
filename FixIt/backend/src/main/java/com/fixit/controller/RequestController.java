package com.fixit.controller;

import com.fixit.dto.*;
import com.fixit.entity.Priority;
import com.fixit.entity.Role;
import com.fixit.entity.Status;
import com.fixit.service.Caller;
import com.fixit.service.RequestService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/maintenance-requests")
public class RequestController {
    private final RequestService service;

    public RequestController(RequestService service) { this.service = service; }

    /** The caller is rebuilt from the VERIFIED token on every request: user id + the role the token is acting as. */
    private static Caller caller(Jwt jwt) { return new Caller(Long.valueOf(jwt.getSubject()), Role.valueOf(jwt.getClaimAsString("role"))); }

    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public RequestResponse create(@Valid @RequestBody CreateRequest r, @AuthenticationPrincipal Jwt jwt) { return service.create(caller(jwt), r); }

    @GetMapping
    public List<RequestResponse> list(@RequestParam(required = false) Status status, @RequestParam(required = false) Priority priority,
                                      @RequestParam(required = false) String q, @AuthenticationPrincipal Jwt jwt) {
        return service.list(caller(jwt), status, priority, q);
    }

    // NOTE: the literal path /summary is matched before /{id}.
    @GetMapping("/summary")
    public SummaryResponse summary(@AuthenticationPrincipal Jwt jwt) { return service.summary(caller(jwt)); }

    @GetMapping("/{id}")
    public RequestResponse get(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) { return service.get(caller(jwt), id); }

    @GetMapping("/{id}/history")
    public List<HistoryResponse> history(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) { return service.history(caller(jwt), id); }

    @PatchMapping("/{id}/status")
    public RequestResponse updateStatus(@PathVariable Long id, @Valid @RequestBody StatusUpdateRequest r, @AuthenticationPrincipal Jwt jwt) {
        return service.updateStatus(caller(jwt), id, r);
    }
}
