package com.avenir.repository;

import com.avenir.entity.SupportTicket;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SupportTicketRepository extends JpaRepository<SupportTicket, Long> {

    List<SupportTicket> findTop30ByCustomerEmailOrderByCreatedAtDesc(String email);

    long countByCustomerEmailAndStatus(String email, SupportTicket.Status status);
}
