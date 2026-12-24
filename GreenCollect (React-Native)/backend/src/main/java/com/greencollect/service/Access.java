package com.greencollect.service;

import java.util.List;

import com.greencollect.entity.AppUser;
import com.greencollect.entity.CollectionRequest;
import com.greencollect.entity.CollectionStatus;
import com.greencollect.entity.Role;

/** Who may see and do what with one request. All the rules are here, so they can be read in one place. */
final class Access {

    private Access() {
    }

    /** Address, phone and notes. user is null for a guest, who proves a booking with its reference. */
    static boolean seesPrivate(CollectionRequest r, AppUser user, String reference) {
        if (r.getRequester() == null && r.getReference().equalsIgnoreCase(reference == null ? "" : reference.trim())) {
            return true;
        }
        if (user == null) {
            return false;
        }
        return switch (user.getRole()) {
            case RESIDENT -> same(r.getRequester(), user);
            case COLLECTOR -> same(r.getCollector(), user);
            case MANAGER -> r.getSociety() != null && r.getSociety().getId().equals(user.getSociety().getId());
        };
    }

    /** The steps this person may take now: a part of what the status allows. */
    static List<CollectionStatus> steps(CollectionRequest r, AppUser user, String reference) {
        return r.getStatus().next().stream().filter(to -> may(r, to, user, reference)).toList();
    }

    static boolean may(CollectionRequest r, CollectionStatus to, AppUser user, String reference) {
        if (to == CollectionStatus.CANCELLED) {
            return seesPrivate(r, user, reference);
        }
        boolean collector = user != null && user.getRole() == Role.COLLECTOR;
        return collector && (r.getCollector() == null || same(r.getCollector(), user)); // no collector yet: free to take
    }

    private static boolean same(AppUser a, AppUser b) {
        return a != null && a.getId().equals(b.getId());
    }
}
