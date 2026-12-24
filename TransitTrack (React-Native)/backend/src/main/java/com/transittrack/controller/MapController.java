package com.transittrack.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.transittrack.dto.response.LiveBusesResponse;
import com.transittrack.dto.response.MapResponse;
import com.transittrack.service.LiveService;
import com.transittrack.service.MapService;

@RestController
@RequestMapping("/api")
public class MapController {

    private final MapService map;
    private final LiveService live;

    public MapController(MapService map, LiveService live) {
        this.map = map;
        this.live = live;
    }

    /** Roads and stops of the whole network. */
    @GetMapping("/map")
    public MapResponse network() {
        return map.network();
    }

    /** Every bus that can be seen now. Routes without one are left out. */
    @GetMapping("/live")
    public List<LiveBusesResponse> buses() {
        return live.allBuses();
    }
}
