package com.carecircle.entity;

/** Priority also sets how many points completing the task is worth. */
public enum Priority {
    LOW(5), MEDIUM(10), HIGH(20);

    private final int points;
    Priority(int points) { this.points = points; }
    public int getPoints() { return points; }
}
