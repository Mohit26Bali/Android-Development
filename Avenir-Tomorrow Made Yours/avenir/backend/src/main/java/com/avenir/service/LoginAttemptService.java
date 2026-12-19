package com.avenir.service;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * Slows down password guessing: after 5 wrong passwords for one email, that
 * email is locked for 5 minutes. A right password clears the count.
 * Kept in memory, so a restart of the server also clears it.
 */
@Service
public class LoginAttemptService {

    static final int MAX_FAILURES = 5;
    static final Duration LOCK_TIME = Duration.ofMinutes(5);

    private static class Entry {
        int failures;
        Instant lockedUntil;
    }

    private final Map<String, Entry> entries = new ConcurrentHashMap<>();

    /** Throws 429 while the email is locked. */
    public void checkNotLocked(String email) {
        Entry entry = entries.get(email);
        if (entry == null || entry.lockedUntil == null) return;

        if (Instant.now().isBefore(entry.lockedUntil)) {
            long minutes = Math.max(1, Duration.between(Instant.now(), entry.lockedUntil).toMinutes() + 1);
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many wrong passwords. Try again in " + minutes + " minute" + (minutes == 1 ? "" : "s"));
        }
        entries.remove(email); // the lock has run out
    }

    public void recordFailure(String email) {
        entries.compute(email, (key, entry) -> {
            Entry e = entry == null ? new Entry() : entry;
            e.failures++;
            if (e.failures >= MAX_FAILURES) e.lockedUntil = Instant.now().plus(LOCK_TIME);
            return e;
        });
    }

    public void recordSuccess(String email) {
        entries.remove(email);
    }
}
