package com.avenir.repository;

import com.avenir.entity.Card;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CardRepository extends JpaRepository<Card, Long> {

    List<Card> findByAccountCustomerEmailOrderByCardIdAsc(String email);

    // The ownership check: a card is found only for the customer who owns its account
    Optional<Card> findByCardIdAndAccountCustomerEmail(Long cardId, String email);

    boolean existsByAccountAccountId(Long accountId);

    boolean existsByCardNumber(String cardNumber);
}
