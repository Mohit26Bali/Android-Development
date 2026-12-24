package com.transittrack.live;

import java.util.List;

/** The road a route follows. Turns a position on Earth into "metres along the route". */
public class RoutePath {

    private static final double EARTH_RADIUS = 6_371_000;
    // Candidates this much further away than the nearest one still count as equally near
    private static final double SAME_DISTANCE = 30;

    /** metres = along the route, offRoute = distance from the road. */
    public record Match(double metres, double offRoute) {
    }

    private final List<PathPoint> points;

    public RoutePath(List<PathPoint> points) {
        if (points.size() < 2) {
            throw new IllegalArgumentException("A path needs at least two points");
        }
        this.points = List.copyOf(points);
    }

    public List<PathPoint> points() {
        return points;
    }

    /** The nearest place on the route, when nothing is known about the bus yet. */
    public Match match(double latitude, double longitude) {
        return match(latitude, longitude, 0, -1);
    }

    /**
     * The nearest place on the route. Some roads are used twice (into a stop and out again), so one spot can be
     * two places on the route. Buses do not reverse: places before `atLeast` metres only count if there is no
     * other, and among the rest the one closest to `expected` wins.
     */
    public Match match(double latitude, double longitude, double expected, double atLeast) {
        double nearest = Double.MAX_VALUE;
        for (int i = 1; i < points.size(); i++) {
            nearest = Math.min(nearest, onSegment(points.get(i - 1), points.get(i), latitude, longitude).offRoute());
        }
        Match best = null;
        for (int i = 1; i < points.size(); i++) {
            Match m = onSegment(points.get(i - 1), points.get(i), latitude, longitude);
            if (m.offRoute() <= nearest + SAME_DISTANCE && (best == null || better(m, best, expected, atLeast))) {
                best = m;
            }
        }
        return best;
    }

    private static boolean better(Match a, Match b, double expected, double atLeast) {
        boolean aAhead = a.metres() >= atLeast;
        boolean bAhead = b.metres() >= atLeast;
        if (aAhead != bAhead) {
            return aAhead;
        }
        return Math.abs(a.metres() - expected) < Math.abs(b.metres() - expected);
    }

    // Over a few hundred metres the Earth is flat enough for plain geometry
    private static Match onSegment(PathPoint a, PathPoint b, double latitude, double longitude) {
        double metresPerDegree = Math.toRadians(1) * EARTH_RADIUS;
        double shrink = Math.cos(Math.toRadians(latitude));
        double bx = (b.longitude() - a.longitude()) * metresPerDegree * shrink;
        double by = (b.latitude() - a.latitude()) * metresPerDegree;
        double px = (longitude - a.longitude()) * metresPerDegree * shrink;
        double py = (latitude - a.latitude()) * metresPerDegree;
        double length2 = bx * bx + by * by;
        double share = length2 == 0 ? 0 : Math.max(0, Math.min(1, (px * bx + py * by) / length2));
        return new Match(a.metres() + share * (b.metres() - a.metres()), Math.hypot(px - share * bx, py - share * by));
    }
}
