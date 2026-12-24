package com.campusconnect.exception;

/** A value that is well formed but breaks a rule, tied to the form field the user should fix. Becomes a 400. */
public class InvalidFieldException extends RuntimeException {

    private final String field;

    public InvalidFieldException(String field, String message) {
        super(message);
        this.field = field;
    }

    public String getField() {
        return field;
    }
}
