package com.foodrescue.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.foodrescue.dto.response.StatsResponse;
import com.foodrescue.service.StatsService;

@RestController
@RequestMapping("/api/stats")
public class StatsController {

    private final StatsService stats;

    public StatsController(StatsService stats) {
        this.stats = stats;
    }

    /** Any logged-in user: totals for the impact strip. */
    @GetMapping
    public StatsResponse impact() {
        return stats.impact();
    }
}
