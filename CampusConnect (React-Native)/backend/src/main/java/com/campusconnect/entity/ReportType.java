package com.campusconnect.entity;

/** What happened to the reporter: they lost it, or they found it. */
public enum ReportType {
    LOST, FOUND;

    public ReportType other() {
        return this == LOST ? FOUND : LOST;
    }
}
