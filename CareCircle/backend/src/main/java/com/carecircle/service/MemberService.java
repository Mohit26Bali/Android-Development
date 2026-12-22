package com.carecircle.service;

import com.carecircle.dto.*;
import com.carecircle.entity.*;
import com.carecircle.exception.*;
import com.carecircle.repository.*;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class MemberService {
    private final HouseholdMemberRepository members;
    private final TaskRepository tasks;
    private final PasswordEncoder encoder;

    public MemberService(HouseholdMemberRepository members, TaskRepository tasks, PasswordEncoder encoder) {
        this.members = members;
        this.tasks = tasks;
        this.encoder = encoder;
    }

    /** Members in household order, each with stats and this week's leaderboard rank. */
    @Transactional(readOnly = true)
    public List<MemberResponse> list() {
        List<MemberResponse> unranked = members.findAllByOrderByIdAsc().stream().map(this::stats).toList();
        List<MemberResponse> byPoints = new ArrayList<>(unranked);
        byPoints.sort(Comparator.comparingLong(MemberResponse::pointsThisWeek).reversed().thenComparing(MemberResponse::id));
        Map<Long, Integer> rank = new HashMap<>();
        for (int i = 0; i < byPoints.size(); i++) {
            // equal points share a rank (1, 1, 3, ...)
            boolean tie = i > 0 && byPoints.get(i).pointsThisWeek() == byPoints.get(i - 1).pointsThisWeek();
            rank.put(byPoints.get(i).id(), tie ? rank.get(byPoints.get(i - 1).id()) : i + 1);
        }
        return unranked.stream().map(m -> new MemberResponse(m.id(), m.name(), m.roleLabel(), m.adult(), m.avatarEmoji(), m.color(), m.openTasks(),
                m.completedThisWeek(), m.pointsThisWeek(), m.totalPoints(), m.streak(), rank.get(m.id()))).toList();
    }

    /** This week's leaderboard: the same members, best first. */
    @Transactional(readOnly = true)
    public List<MemberResponse> leaderboard() {
        return list().stream().sorted(Comparator.comparingInt(MemberResponse::rank).thenComparing(MemberResponse::id)).toList();
    }

    public MemberResponse add(Long callerId, MemberRequest r) {
        HouseholdMember caller = members.findById(callerId).orElseThrow(() -> new UnauthorizedException("Member no longer exists"));
        if (!caller.isAdult()) throw new ForbiddenException("Only adults can add household members");
        HouseholdMember m = members.save(new HouseholdMember(r.name().trim(), r.roleLabel().trim(), r.adult(), r.avatarEmoji().trim(), r.color().toUpperCase(), encoder.encode(r.pin())));
        return stats(m);
    }

    private MemberResponse stats(HouseholdMember m) {
        LocalDate today = LocalDate.now();
        List<Task> week = tasks.findByCompletedByIdAndCompletedAtGreaterThanEqual(m.getId(), today.minusDays(6).atStartOfDay()).stream()
                .filter(t -> t.getStatus() == Status.COMPLETED).toList();
        long pointsWeek = week.stream().mapToLong(Task::getPoints).sum();
        // Streak: distinct days with a completion in the last 60 days, counted back from today (or yesterday).
        Set<LocalDate> days = tasks.findByCompletedByIdAndCompletedAtGreaterThanEqual(m.getId(), today.minusDays(60).atStartOfDay()).stream()
                .filter(t -> t.getStatus() == Status.COMPLETED).map(t -> t.getCompletedAt().toLocalDate()).collect(Collectors.toSet());
        LocalDate cursor = days.contains(today) ? today : today.minusDays(1);
        int streak = 0;
        while (days.contains(cursor)) { streak++; cursor = cursor.minusDays(1); }
        return MemberResponse.of(m, tasks.countByAssigneeIdAndStatus(m.getId(), Status.OPEN), week.size(), pointsWeek, tasks.totalPoints(m.getId()), streak, 0);
    }
}
