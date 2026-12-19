package com.avenir.controller;

import com.avenir.dto.InsightsResponse;
import com.avenir.service.InsightsService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Spending insights for the logged-in customer (CUSTOMER only). */
@RestController
@RequestMapping("/api/insights")
public class InsightsController {

    private final InsightsService service;

    public InsightsController(InsightsService service) {
        this.service = service;
    }

    @GetMapping
    public InsightsResponse insights(Authentication auth) {
        return service.get(auth.getName());
    }
}
