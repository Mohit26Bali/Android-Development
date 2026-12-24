package com.transittrack.entity;

/** How full a bus is, from least to most. The order matters: the middle answer of several riders is used. */
public enum CrowdLevel {
    SEATS, STANDING, FULL
}
