package com.carecircle.controller;

import com.carecircle.dto.*;
import com.carecircle.service.MemberService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/household")
public class HouseholdController {
    private final MemberService members;
    private final String name;

    public HouseholdController(MemberService members, @Value("${app.household-name}") String name) {
        this.members = members;
        this.name = name;
    }

    @GetMapping
    public Map<String, Object> info() { return Map.of("name", name, "memberCount", members.list().size()); }

    /** Household members with stats (open tasks, points this week, streak, rank). */
    @GetMapping("/members")
    public List<MemberResponse> list() { return members.list(); }

    /** Adults only. */
    @PostMapping("/members") @ResponseStatus(HttpStatus.CREATED)
    public MemberResponse add(@Valid @RequestBody MemberRequest r, @AuthenticationPrincipal Jwt jwt) { return members.add(Long.valueOf(jwt.getSubject()), r); }

    /** This week's leaderboard, best first. */
    @GetMapping("/leaderboard")
    public List<MemberResponse> leaderboard() { return members.leaderboard(); }
}
