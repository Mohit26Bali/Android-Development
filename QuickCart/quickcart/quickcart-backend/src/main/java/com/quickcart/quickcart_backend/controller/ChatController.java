package com.quickcart.quickcart_backend.controller;

import com.quickcart.quickcart_backend.dto.ChatRequest;
import com.quickcart.quickcart_backend.dto.ChatResponse;
import com.quickcart.quickcart_backend.service.ChatService;

import jakarta.validation.Valid;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// The shop assistant (customers only, see SecurityConfig).
@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping
    public ChatResponse chat(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ChatRequest request) {

        // The customer comes from the login token, never from the request
        return chatService.chat(jwt.getSubject(), request);
    }
}
