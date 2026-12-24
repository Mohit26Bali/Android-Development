package com.campusconnect.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Stops password guessing: after 5 wrong tries an email has to wait 5 minutes. In memory only. */
@Component
public class LoginGuard {

    private static final int TRIES = 5;
    private static final Duration WAIT = Duration.ofMinutes(5);

    private record Failures(int count, Instant last) {
    }

    private final Map<String, Failures> failures = new ConcurrentHashMap<>();
    private final Clock clock;

    public LoginGuard(Clock clock) {
        this.clock = clock;
    }

    public void check(String email) {
        Instant now = clock.instant();
        failures.values().removeIf(f -> f.last().plus(WAIT).isBefore(now));
        Failures f = failures.get(email);
        if (f != null && f.count() >= TRIES) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many wrong tries. Please wait 5 minutes.");
        }
    }

    public void failed(String email) {
        failures.merge(email, new Failures(1, clock.instant()),
                (old, one) -> new Failures(old.count() + 1, one.last()));
    }

    public void succeeded(String email) {
        failures.remove(email);
    }
}
