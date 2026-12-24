package com.transittrack.dto.response;

import java.util.List;

public record StopResponse(Long id, String name, String area, List<RouteRef> routes) {

    public record RouteRef(Long id, String routeNumber, String destination) {
    }
}
