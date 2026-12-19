package com.avenir.dto;

import com.avenir.entity.SupportTicket;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;

/** Messages to the support team: what is sent, and what comes back. */
public final class SupportDtos {

    private SupportDtos() {}

    public record Send(
            String category,
            @NotBlank @Size(min = 3, max = 80) String subject,
            @NotBlank @Size(min = 10, max = 1000) String message
    ) {}

    public record View(Long ticketId, String category, String subject, String message,
                       String status, LocalDateTime createdAt) {
        public static View from(SupportTicket t) {
            return new View(t.getTicketId(), t.getCategory(), t.getSubject(), t.getMessage(),
                    t.getStatus().name(), t.getCreatedAt());
        }
    }
}
