package com.transittrack.controller;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.transittrack.dto.request.StartBusRequest;
import com.transittrack.dto.response.RouteLiveResponse;
import com.transittrack.service.DemoService;

import jakarta.validation.Valid;

/** The demo's remote control for a pretend bus. Switched off entirely with app.demo.enabled=false. */
@RestController
@RequestMapping("/api/demo/routes/{routeId}/bus")
@ConditionalOnProperty(name = "app.demo.enabled", havingValue = "true")
public class DemoController {

    private final DemoService demo;

    public DemoController(DemoService demo) {
        this.demo = demo;
    }

    /** Start (or restart) the bus. Body is optional: {"speed": 10, "lateMinutes": 3}. */
    @PostMapping
    public RouteLiveResponse start(@PathVariable Long routeId,
                                   @Valid @RequestBody(required = false) StartBusRequest request) {
        return demo.start(routeId, request);
    }

    @PostMapping("/lose-signal")
    public RouteLiveResponse loseSignal(@PathVariable Long routeId) {
        return demo.signal(routeId, false);
    }

    @PostMapping("/restore-signal")
    public RouteLiveResponse restoreSignal(@PathVariable Long routeId) {
        return demo.signal(routeId, true);
    }

    @DeleteMapping
    public RouteLiveResponse stop(@PathVariable Long routeId) {
        return demo.stop(routeId);
    }
}
