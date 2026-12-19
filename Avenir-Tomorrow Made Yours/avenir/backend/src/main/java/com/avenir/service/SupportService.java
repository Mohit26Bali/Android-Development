package com.avenir.service;

import com.avenir.dto.SupportDtos.Send;
import com.avenir.dto.SupportDtos.View;
import com.avenir.entity.Customer;
import com.avenir.entity.Notification;
import com.avenir.entity.SupportTicket;
import com.avenir.repository.CustomerRepository;
import com.avenir.repository.SupportTicketRepository;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** "Contact us": a customer sends a message and can see their earlier ones. */
@Service
@Transactional(readOnly = true)
public class SupportService {

    static final int MAX_OPEN = 5; // stops one person flooding the team
    private static final Set<String> CATEGORIES = Set.of("GENERAL", "CARD", "ACCOUNT", "PAYMENT", "LOAN", "OTHER");

    private final SupportTicketRepository tickets;
    private final CustomerRepository customers;
    private final NotificationService notifier;

    public SupportService(SupportTicketRepository tickets, CustomerRepository customers,
                          NotificationService notifier) {
        this.tickets = tickets;
        this.customers = customers;
        this.notifier = notifier;
    }

    public List<View> list(String email) {
        return tickets.findTop30ByCustomerEmailOrderByCreatedAtDesc(email).stream().map(View::from).toList();
    }

    @Transactional
    public View send(String email, Send request) {
        String category = request.category() == null || request.category().isBlank()
                ? "GENERAL" : request.category().trim().toUpperCase();
        if (!CATEGORIES.contains(category)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown topic");
        }
        if (tickets.countByCustomerEmailAndStatus(email, SupportTicket.Status.OPEN) >= MAX_OPEN) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "You already have " + MAX_OPEN + " open requests. We will answer those first");
        }
        Customer customer = customers.findByEmail(email).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found"));

        SupportTicket ticket = tickets.save(new SupportTicket(customer, category,
                request.subject().trim(), request.message().trim()));
        notifier.send(customer, Notification.Type.INFO, "We got your message",
                "Request #" + ticket.getTicketId() + " (" + ticket.getSubject() + ") is with our team.");
        return View.from(ticket);
    }
}
