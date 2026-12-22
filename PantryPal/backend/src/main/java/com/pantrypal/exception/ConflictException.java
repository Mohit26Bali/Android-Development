package com.pantrypal.exception;

/** Maps to HTTP 409, e.g. registering an email that already exists. */
public class ConflictException extends RuntimeException {
    public ConflictException(String message) { super(message); }
}
