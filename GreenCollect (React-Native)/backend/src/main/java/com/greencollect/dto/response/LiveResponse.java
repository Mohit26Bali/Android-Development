package com.greencollect.dto.response;

/**
 * Where the collector is, for the person who booked. Everything but state is null when it is OFF.
 * metres is a straight line. metres and stopsBefore are null when the pickup is not on the map.
 */
public record LiveResponse(State state, Double latitude, Double longitude, Long secondsAgo, Long metres, Integer stopsBefore) {

    /** LOST: the phone has not been heard from for a minute, so this is where the collector was last seen. */
    public enum State { OFF, LIVE, LOST }

    public static final LiveResponse OFF = new LiveResponse(State.OFF, null, null, null, null, null);
}
