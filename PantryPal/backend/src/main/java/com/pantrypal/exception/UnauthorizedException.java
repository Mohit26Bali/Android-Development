package com.pantrypal.exception;

/** Maps to HTTP 401, e.g. wrong email or password. */
public class UnauthorizedException extends RuntimeException {
    public UnauthorizedException(String message) { super(message); }
}
