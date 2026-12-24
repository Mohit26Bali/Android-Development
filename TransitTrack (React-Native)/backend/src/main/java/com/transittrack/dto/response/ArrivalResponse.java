package com.transittrack.dto.response;

import java.time.format.DateTimeFormatter;

import com.transittrack.live.Arrival;
import com.transittrack.live.Confidence;

/** minMinutes and maxMinutes are different only when confidence is AGEING ("4 to 7 min"). */
public record ArrivalResponse(Long stopId, int sequenceNumber, String plannedTime, Confidence confidence,
                              Integer minMinutes, Integer maxMinutes) {

    public static final DateTimeFormatter HH_MM = DateTimeFormatter.ofPattern("HH:mm");

    public static ArrivalResponse from(Long stopId, Arrival a) {
        return new ArrivalResponse(stopId, a.sequence(), a.planned() == null ? null : a.planned().format(HH_MM),
                a.confidence(), a.minMinutes(), a.maxMinutes());
    }
}
