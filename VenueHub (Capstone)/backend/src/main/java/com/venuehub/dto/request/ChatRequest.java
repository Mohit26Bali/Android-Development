package com.venuehub.dto.request;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** What the app sends to the assistant: the new question and the last few messages, so it remembers the conversation. */
public record ChatRequest(
        @NotBlank(message = "Message is required") @Size(max = 500, message = "Message must be at most 500 characters") String message,
        @Size(max = 10, message = "History can hold at most 10 messages") @Valid List<Turn> history) {

    /** One earlier message. Only "user" and "assistant" are accepted, so the app can never smuggle in its own "system" rules. */
    public record Turn(
            @NotBlank @Pattern(regexp = "user|assistant", message = "Role must be user or assistant") String role,
            @NotBlank @Size(max = 1000, message = "History message is too long") String content) {
    }
}
