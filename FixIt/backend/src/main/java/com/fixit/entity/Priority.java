package com.fixit.entity;

/** Priority also fixes the service-level target: how many hours a request may stay unresolved. */
public enum Priority {
    LOW(168), MEDIUM(72), HIGH(24);

    private final int slaHours;
    Priority(int slaHours) { this.slaHours = slaHours; }
    public int getSlaHours() { return slaHours; }
}
