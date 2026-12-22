package com.carecircle.dto;

import com.carecircle.entity.HouseholdMember;

/** The minimal public card shown on the "who's using the app?" picker (no stats, no PIN). */
public record ProfileResponse(Long id, String name, String roleLabel, boolean adult, String avatarEmoji, String color) {
    public static ProfileResponse of(HouseholdMember m) {
        return new ProfileResponse(m.getId(), m.getName(), m.getRoleLabel(), m.isAdult(), m.getAvatarEmoji(), m.getColor());
    }
}
