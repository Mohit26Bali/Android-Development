package com.carecircle.entity;

/** How often a routine repeats. Completing a repeating task automatically creates the next one. */
public enum Recurrence {
    NONE(0), DAILY(1), WEEKLY(7);

    private final int days;
    Recurrence(int days) { this.days = days; }
    public int getDays() { return days; }
}
