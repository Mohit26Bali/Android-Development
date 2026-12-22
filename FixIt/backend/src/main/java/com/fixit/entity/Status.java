package com.fixit.entity;

import java.util.List;

/**
 * The request life-cycle as a small STATE MACHINE. This is the single source of truth for which moves are legal:
 *   OPEN        -> IN_PROGRESS | ON_HOLD
 *   IN_PROGRESS -> ON_HOLD | RESOLVED
 *   ON_HOLD     -> IN_PROGRESS
 *   RESOLVED    -> (terminal, nothing)
 * The service rejects anything else with HTTP 400, and the API also returns the legal next moves so the app never
 * has to duplicate these rules.
 */
public enum Status {
    OPEN, IN_PROGRESS, ON_HOLD, RESOLVED;

    public List<Status> next() {
        return switch (this) {
            case OPEN -> List.of(IN_PROGRESS, ON_HOLD);
            case IN_PROGRESS -> List.of(ON_HOLD, RESOLVED);
            case ON_HOLD -> List.of(IN_PROGRESS);
            case RESOLVED -> List.of();
        };
    }

    public boolean canMoveTo(Status target) { return next().contains(target); }
}
