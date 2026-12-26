package com.venuehub.service;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/** Sends a notice only after the booking transaction has committed, so nobody hears about a booking that was rolled back. */
@Component
public class NotificationListener {

    private final NotificationService notifications;

    public NotificationListener(NotificationService notifications) {
        this.notifications = notifications;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onNotice(UserNotice notice) {
        notifications.send(notice.userId(), notice.title(), notice.body());
    }
}
