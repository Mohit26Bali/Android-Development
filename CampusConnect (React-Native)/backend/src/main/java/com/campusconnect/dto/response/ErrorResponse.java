package com.campusconnect.dto.response;

import java.util.Map;

/** Every error has this shape. fieldErrors maps a form field to its message, and may be empty. */
public record ErrorResponse(int status, String message, Map<String, String> fieldErrors) {

    public static ErrorResponse of(int status, String message) {
        return new ErrorResponse(status, message, Map.of());
    }
}
