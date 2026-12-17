package com.splitmate.splitmate.controller;

import com.splitmate.splitmate.dto.CreateGroupRequest;
import com.splitmate.splitmate.dto.GroupResponse;
import com.splitmate.splitmate.dto.JoinGroupRequest;
import com.splitmate.splitmate.service.GroupService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// The logged-in person's groups: list, create, join
@RestController
@RequestMapping("/api/groups")
public class GroupsController {

    private final GroupService groupService;

    public GroupsController(GroupService groupService) {
        this.groupService = groupService;
    }

    @GetMapping
    public List<GroupResponse> mine(@AuthenticationPrincipal Jwt jwt) {
        return groupService.mine(memberId(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GroupResponse create(@Valid @RequestBody CreateGroupRequest request,
                                @AuthenticationPrincipal Jwt jwt) {
        return groupService.create(request.name(), memberId(jwt));
    }

    @PostMapping("/join")
    public GroupResponse join(@Valid @RequestBody JoinGroupRequest request,
                              @AuthenticationPrincipal Jwt jwt) {
        return groupService.join(request.code(), memberId(jwt));
    }

    // Who is calling is read from the token, never from the request
    private Long memberId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}
