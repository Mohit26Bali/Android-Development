package com.carecircle.exception;

/** Maps to HTTP 429, used when a member has entered a wrong PIN too many times. */
public class TooManyRequestsException extends RuntimeException {
    public TooManyRequestsException(String message) { super(message); }
}
