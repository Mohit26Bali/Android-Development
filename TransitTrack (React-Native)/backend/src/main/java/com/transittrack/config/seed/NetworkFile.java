package com.transittrack.config.seed;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

import org.springframework.core.io.ClassPathResource;

/** Reads seed/network.txt: where the sample stops are, and the road between each pair of them. */
class NetworkFile {

    // 18 km/h, stops included: a usual speed for a bus in city traffic
    private static final double METRES_PER_MINUTE = 300;

    record Place(double latitude, double longitude) {
    }

    /** path is "latitude,longitude;latitude,longitude;..." */
    record Road(int metres, String path) {

        int minutes() {
            return Math.max(2, (int) Math.round(metres / METRES_PER_MINUTE));
        }
    }

    private final Map<String, Place> places = new HashMap<>();
    private final Map<String, Road> roads = new HashMap<>();

    NetworkFile() {
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(
                new ClassPathResource("seed/network.txt").getInputStream(), StandardCharsets.UTF_8))) {
            reader.lines().filter(line -> !line.startsWith("#") && !line.isBlank()).map(line -> line.split("\\|"))
                    .forEach(p -> {
                        if (p[0].equals("stop")) {
                            places.put(p[1], new Place(Double.parseDouble(p[2]), Double.parseDouble(p[3])));
                        } else {
                            roads.put(p[1] + "|" + p[2], new Road(Integer.parseInt(p[3]), p[4]));
                        }
                    });
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** Null for a stop that is not part of the sample network. */
    Place place(String stop) {
        return places.get(stop);
    }

    Road road(String from, String to) {
        return roads.get(from + "|" + to);
    }
}
