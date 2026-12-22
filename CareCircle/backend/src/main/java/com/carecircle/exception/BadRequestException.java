package com.carecircle.exception;

/** Maps to HTTP 400 for business-rule violations that are not simple field validation (e.g. booking a past slot). */
public class BadRequestException extends RuntimeException {
    public BadRequestException(String message) { super(message); }
}
