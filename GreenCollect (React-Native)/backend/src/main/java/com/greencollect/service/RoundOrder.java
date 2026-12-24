package com.greencollect.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import com.greencollect.entity.CollectionRequest;
import com.greencollect.entity.Place;

/** A suggested order for a round: always the closest stop next. Straight lines, so it is a suggestion and not a route. */
final class RoundOrder {

    private RoundOrder() {
    }

    /** Stops without a place on the map come last, in the order they had. */
    static List<CollectionRequest> from(Place start, List<CollectionRequest> stops) {
        List<CollectionRequest> left = new ArrayList<>(stops.stream().filter(r -> r.getPlace() != null).toList());
        List<CollectionRequest> ordered = new ArrayList<>();
        Place at = start;
        while (!left.isEmpty()) {
            Place here = at;
            CollectionRequest next = left.stream().min(Comparator.comparingDouble(r -> here.metresTo(r.getPlace()))).orElseThrow();
            left.remove(next);
            ordered.add(next);
            at = next.getPlace();
        }
        stops.stream().filter(r -> r.getPlace() == null).forEach(ordered::add);
        return ordered;
    }
}
