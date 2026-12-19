package com.avenir.dto;

import com.avenir.entity.Card;
import java.math.BigDecimal;
import java.time.LocalDate;

/** A card as the app sees it. Never contains the full number. */
public record CardResponse(
        Long cardId,
        Long accountId,
        String accountNumber,
        String last4,
        String holderName,
        LocalDate expiry,
        String status,
        boolean onlinePayments,
        BigDecimal dailyLimit,
        BigDecimal spentToday
) {
    public static CardResponse from(Card c, BigDecimal spentToday) {
        String number = c.getCardNumber();
        return new CardResponse(c.getCardId(), c.getAccount().getAccountId(),
                c.getAccount().getAccountNumber(), number.substring(number.length() - 4),
                c.getHolderName(), c.getExpiry(), c.getStatus().name(),
                c.isOnlinePayments(), c.getDailyLimit(), spentToday);
    }
}
