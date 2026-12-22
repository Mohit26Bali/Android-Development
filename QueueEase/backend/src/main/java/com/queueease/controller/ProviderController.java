package com.queueease.controller;

import com.queueease.dto.*;
import com.queueease.service.*;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class ProviderController {
    private final ProviderService providers;
    private final QueueService queue;

    public ProviderController(ProviderService providers, QueueService queue) {
        this.providers = providers;
        this.queue = queue;
    }

    @GetMapping("/providers")
    public List<ProviderResponse> list(@RequestParam(required = false) String category) { return providers.list(category); }

    @GetMapping("/categories")
    public List<String> categories() { return providers.categories(); }

    @GetMapping("/providers/{id}")
    public ProviderResponse get(@PathVariable Long id) { return providers.get(id); }

    @GetMapping("/providers/{id}/slots")
    public List<SlotResponse> slots(@PathVariable Long id, @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return providers.slots(id, date);
    }

    // ---- walk-in queue ----
    @GetMapping("/providers/{id}/queue")
    public QueueStatusResponse queueStatus(@PathVariable Long id) { return queue.status(id); }

    @PostMapping("/providers/{id}/tokens") @ResponseStatus(HttpStatus.CREATED)
    public TokenResponse takeToken(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) { return queue.take(Long.valueOf(jwt.getSubject()), id); }

    @GetMapping("/tokens")
    public List<TokenResponse> myTokens(@AuthenticationPrincipal Jwt jwt) { return queue.mine(Long.valueOf(jwt.getSubject())); }

    @PatchMapping("/tokens/{id}/cancel")
    public TokenResponse cancelToken(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) { return queue.cancel(Long.valueOf(jwt.getSubject()), id); }
}
