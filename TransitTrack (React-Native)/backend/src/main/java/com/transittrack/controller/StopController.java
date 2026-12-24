package com.transittrack.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.transittrack.dto.response.StopArrivalResponse;
import com.transittrack.dto.response.StopResponse;
import com.transittrack.service.LiveService;
import com.transittrack.service.StopService;

@RestController
@RequestMapping("/api/stops")
public class StopController {

    private final StopService stops;
    private final LiveService live;

    public StopController(StopService stops, LiveService live) {
        this.stops = stops;
        this.live = live;
    }

    @GetMapping
    public List<StopResponse> list() {
        return stops.list();
    }

    @GetMapping("/{id}/arrivals")
    public List<StopArrivalResponse> arrivals(@PathVariable Long id) {
        return live.forStop(id);
    }
}
