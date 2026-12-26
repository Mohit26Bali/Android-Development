package com.venuehub.service;

/** "Tell this user something" - published inside a booking transaction, delivered only after it commits. */
public record UserNotice(Long userId, String title, String body) {
}
