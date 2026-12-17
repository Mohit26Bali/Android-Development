package com.splitmate.splitmate.dto;

// A group as the app sees it
public record GroupResponse(Long id, String name, String joinCode, long memberCount) {
}

/*
 * Returns this JSON:
 * { "id": 1, "name": "Flat 12", "joinCode": "K7M2QX", "memberCount": 4 }
 */
