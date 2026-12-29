package com.venuehub.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** The assistant's answer is cleaned to plain text, and its rules say what it must never do. */
class ChatServiceTest {

    @Test
    @DisplayName("markdown, backticks and fancy spaces are removed; a '* ' list becomes '- '")
    void plainText() {
        assertThat(ChatService.plain("**Bold** and `code` on 2\u202fJan\u00a02027")).isEqualTo("Bold and code on 2 Jan 2027");
        assertThat(ChatService.plain("* one\n* two")).isEqualTo("- one\n- two");
        assertThat(ChatService.plain("  plain  ")).isEqualTo("plain");
    }

    @Test
    @DisplayName("the rules forbid booking, cancelling and paying, and keep the assistant on VenueHub")
    void rulesProtectTheMember() {
        assertThat(ChatService.RULES).contains("cannot book, cancel, move or pay").contains("Answer only about VenueHub").contains("Never make up");
    }
}
