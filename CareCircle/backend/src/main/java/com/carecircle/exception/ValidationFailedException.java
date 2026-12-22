package com.carecircle.exception;

/** Maps to HTTP 400 with a fieldErrors entry, for rules that need a lookup (e.g. "that assignee does not exist"). */
public class ValidationFailedException extends RuntimeException {
    private final String field;
    public ValidationFailedException(String field, String message) { super(message); this.field = field; }
    public String getField() { return field; }
}
