package com.carecircle.dto;

import com.carecircle.entity.HouseholdMember;

/**
 * A household member with their stats. pointsThisWeek covers the rolling last 7 days (today and the 6 before);
 * streak = consecutive days with at least one completed task, counting back from today (or yesterday, so the streak is
 * not lost until a whole day passes with nothing done); rank = position on this week's leaderboard.
 */
public record MemberResponse(Long id, String name, String roleLabel, boolean adult, String avatarEmoji, String color,
                             long openTasks, long completedThisWeek, long pointsThisWeek, long totalPoints, int streak, int rank) {
    public static MemberResponse of(HouseholdMember m, long open, long doneWeek, long ptsWeek, long total, int streak, int rank) {
        return new MemberResponse(m.getId(), m.getName(), m.getRoleLabel(), m.isAdult(), m.getAvatarEmoji(), m.getColor(), open, doneWeek, ptsWeek, total, streak, rank);
    }
}
