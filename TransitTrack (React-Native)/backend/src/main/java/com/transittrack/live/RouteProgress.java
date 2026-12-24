package com.transittrack.live;

import java.util.List;

/**
 * Converts between "metres along the route" and "timetable minutes since departure".
 * Between two stops we assume a steady speed.
 */
public class RouteProgress {

    private final List<StopPoint> points;

    public RouteProgress(List<StopPoint> orderedPoints) {
        if (orderedPoints.size() < 2) {
            throw new IllegalArgumentException("A route needs at least two stops");
        }
        this.points = List.copyOf(orderedPoints);
    }

    public List<StopPoint> points() {
        return points;
    }

    public int totalMinutes() {
        return points.get(points.size() - 1).minutesFromStart();
    }

    public int totalMetres() {
        return points.get(points.size() - 1).metresFromStart();
    }

    public double minutesAt(double metres) {
        for (int i = 1; i < points.size(); i++) {
            StopPoint a = points.get(i - 1);
            StopPoint b = points.get(i);
            if (metres <= b.metresFromStart()) {
                return between(metres, a.metresFromStart(), b.metresFromStart(),
                        a.minutesFromStart(), b.minutesFromStart());
            }
        }
        return totalMinutes();
    }

    public int metresAt(double minutes) {
        for (int i = 1; i < points.size(); i++) {
            StopPoint a = points.get(i - 1);
            StopPoint b = points.get(i);
            if (minutes <= b.minutesFromStart()) {
                return (int) Math.round(between(minutes, a.minutesFromStart(), b.minutesFromStart(),
                        a.metresFromStart(), b.metresFromStart()));
            }
        }
        return totalMetres();
    }

    // Straight-line conversion of x from the range [x0, x1] to [y0, y1], never below y0
    private static double between(double x, double x0, double x1, double y0, double y1) {
        if (x1 <= x0) {
            return y1;
        }
        double share = Math.max(0, (x - x0) / (x1 - x0));
        return y0 + share * (y1 - y0);
    }
}
