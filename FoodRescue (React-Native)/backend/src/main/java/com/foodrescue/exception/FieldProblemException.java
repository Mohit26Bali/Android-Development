package com.foodrescue.exception;

import org.springframework.http.HttpStatus;

/** An error that belongs to one form field, so the app can show it under that field (e.g. a wrong password). */
public class FieldProblemException extends RuntimeException {

    private final HttpStatus status;
    private final String field;

    public FieldProblemException(HttpStatus status, String field, String message) {
        super(message);
        this.status = status;
        this.field = field;
    }

    public HttpStatus getStatus() { return status; }
    public String getField() { return field; }
}
