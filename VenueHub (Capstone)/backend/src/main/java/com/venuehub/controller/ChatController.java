package com.venuehub.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.venuehub.dto.request.ChatRequest;
import com.venuehub.dto.response.ChatResponse;
import com.venuehub.security.CurrentUser;
import com.venuehub.service.ChatService;

import jakarta.validation.Valid;

/** The assistant (members only, see SecurityConfig). The member is always the one in the login token, never anything in the request. */
@RestController
@RequestMapping("/api/v1/chat")
public class ChatController {

    private final ChatService chat;

    public ChatController(ChatService chat) {
        this.chat = chat;
    }

    @PostMapping
    public ChatResponse ask(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ChatRequest request) {
        return chat.chat(CurrentUser.from(jwt).id(), request);
    }
}
