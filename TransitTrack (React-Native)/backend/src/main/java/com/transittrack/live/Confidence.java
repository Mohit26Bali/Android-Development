package com.transittrack.live;

/** How far an arrival time can be trusted. Decided here on the server, never by the app. */
public enum Confidence {
    /** The bus was seen less than a minute ago. */
    LIVE,
    /** Last seen 1 to 5 minutes ago: we give a range, not one number. */
    AGEING,
    /** Not seen recently: worked out from its last known lateness or from riders' delay reports. */
    ESTIMATED,
    /** Timetable only. */
    SCHEDULED
}
