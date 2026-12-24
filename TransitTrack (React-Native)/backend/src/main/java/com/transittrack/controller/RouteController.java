package com.transittrack.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.transittrack.dto.request.CrowdRequest;
import com.transittrack.dto.response.CrowdResponse;
import com.transittrack.dto.response.RouteLiveResponse;
import com.transittrack.dto.response.RouteResponse;
import com.transittrack.dto.response.RouteStopResponse;
import com.transittrack.service.CrowdService;
import com.transittrack.service.LiveService;
import com.transittrack.service.RouteService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/routes")
public class RouteController {

    private final RouteService routes;
    private final LiveService live;
    private final CrowdService crowds;

    public RouteController(RouteService routes, LiveService live, CrowdService crowds) {
        this.routes = routes;
        this.live = live;
        this.crowds = crowds;
    }

    /** Active routes, optional ?q= (route number, place or stop name). */
    @GetMapping
    public List<RouteResponse> list(@RequestParam(required = false) String q) {
        return routes.list(q);
    }

    @GetMapping("/{id}")
    public RouteResponse get(@PathVariable Long id) {
        return routes.get(id);
    }

    @GetMapping("/{id}/stops")
    public List<RouteStopResponse> stops(@PathVariable Long id) {
        return routes.stops(id);
    }

    /** A rider says how full the bus is. A new answer from the same phone replaces the old one. */
    @PostMapping("/{id}/crowd")
    public CrowdResponse crowd(@PathVariable Long id, @Valid @RequestBody CrowdRequest request) {
        return crowds.say(id, request);
    }

    /** Bus position, next arrival at every stop with its confidence, and current alerts. Poll every few seconds. */
    @GetMapping("/{id}/live")
    public RouteLiveResponse live(@PathVariable Long id) {
        return live.forRoute(id);
    }
}
