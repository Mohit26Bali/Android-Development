package com.greencollect.entity;

/** Signing up always makes a RESIDENT. Collectors and managers cannot be made through the API. */
public enum Role {
    RESIDENT, COLLECTOR, MANAGER
}
