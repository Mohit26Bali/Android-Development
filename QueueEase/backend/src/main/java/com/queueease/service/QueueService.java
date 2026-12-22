package com.queueease.service;

import com.queueease.dto.*;
import com.queueease.entity.*;
import com.queueease.exception.*;
import com.queueease.repository.*;
import java.time.LocalDate;
import java.util.List;
import java.util.Random;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Walk-in queue ("take a token"). Each provider has one counter row per day (QueueState).
 *  - Taking a token locks that row so concurrent customers always receive different numbers.
 *  - Position is derived: ahead = token - nowServing - 1; token == nowServing means "your turn".
 *  - A scheduler simulates the counter staff calling customers and new walk-ins arriving,
 *    so the live screen keeps moving during a demo.
 */
@Service
public class QueueService {
    private final QueueStateRepository states;
    private final QueueTokenRepository tokens;
    private final ServiceProviderRepository providers;
    private final AppUserRepository users;
    private final Random random = new Random();

    public QueueService(QueueStateRepository states, QueueTokenRepository tokens, ServiceProviderRepository providers, AppUserRepository users) {
        this.states = states;
        this.tokens = tokens;
        this.providers = providers;
        this.users = users;
    }

    /** Today's counter for a provider, created on first use with a believable line already waiting. */
    @Transactional
    public QueueState ensureState(Long providerId) {
        LocalDate today = LocalDate.now();
        return states.findByProviderIdAndQueueDate(providerId, today).orElseGet(() -> {
            int serving = 1 + random.nextInt(4);
            try {
                return states.saveAndFlush(new QueueState(providerId, today, serving, serving + 2 + random.nextInt(6)));
            } catch (DataIntegrityViolationException raced) { // another request created it first
                return states.findByProviderIdAndQueueDate(providerId, today).orElseThrow();
            }
        });
    }

    /** People waiting = tokens issued but not yet called. */
    public int waiting(Long providerId) {
        QueueState s = ensureState(providerId);
        return Math.max(0, s.getLastIssued() - s.getNowServing());
    }

    @Transactional
    public QueueStatusResponse status(Long providerId) {
        ServiceProvider p = provider(providerId);
        QueueState s = ensureState(providerId);
        int waiting = Math.max(0, s.getLastIssued() - s.getNowServing());
        return new QueueStatusResponse(p.getId(), p.getName(), s.getNowServing(), s.getLastIssued(), waiting,
                waiting * p.getPerCustomerMinutes(), p.getPerCustomerMinutes());
    }

    @Transactional
    public TokenResponse take(Long userId, Long providerId) {
        ServiceProvider p = provider(providerId);
        ensureState(providerId);
        QueueState s = states.findForUpdate(providerId, LocalDate.now()).orElseThrow(); // row lock held until commit
        // One live token per customer per provider: a token that has not been served yet blocks a second one.
        tokens.findFirstByUserIdAndProviderIdAndQueueDateAndStatus(userId, providerId, LocalDate.now(), QueueToken.Status.ACTIVE)
                .filter(t -> t.getTokenNumber() >= s.getNowServing())
                .ifPresent(t -> { throw new ConflictException("You already hold token #" + t.getTokenNumber() + " at " + p.getName()); });
        s.setLastIssued(s.getLastIssued() + 1);
        QueueToken t = new QueueToken();
        t.setProvider(p);
        t.setQueueDate(LocalDate.now());
        t.setTokenNumber(s.getLastIssued());
        t.setUser(users.getReferenceById(userId));
        return TokenResponse.of(tokens.save(t), s.getNowServing());
    }

    /** The customer's tokens for today, newest first, each with its live position. */
    @Transactional
    public List<TokenResponse> mine(Long userId) {
        return tokens.findByUserIdAndQueueDateOrderByIssuedAtDesc(userId, LocalDate.now()).stream()
                .map(t -> TokenResponse.of(t, ensureState(t.getProvider().getId()).getNowServing())).toList();
    }

    @Transactional
    public TokenResponse cancel(Long userId, Long tokenId) {
        QueueToken t = tokens.findById(tokenId).filter(x -> x.getUser().getId().equals(userId))
                .orElseThrow(() -> new NotFoundException("Token " + tokenId + " not found"));
        int serving = ensureState(t.getProvider().getId()).getNowServing();
        if (t.getStatus() == QueueToken.Status.CANCELLED) throw new ConflictException("This token is already cancelled");
        if (t.getTokenNumber() <= serving) throw new ConflictException("This token has already been called, so it cannot be cancelled");
        t.setStatus(QueueToken.Status.CANCELLED);
        return TokenResponse.of(t, serving);
    }

    /** DEMO SIMULATOR: every 40 s the counter calls the next person, and a new walk-in sometimes joins. */
    @Scheduled(fixedDelay = 40_000, initialDelay = 40_000)
    @Transactional
    public void simulate() {
        for (QueueState s : states.findByQueueDate(LocalDate.now())) {
            if (s.getNowServing() < s.getLastIssued() && random.nextDouble() < .85) s.setNowServing(s.getNowServing() + 1);
            if (random.nextDouble() < .35) s.setLastIssued(s.getLastIssued() + 1);
        }
    }

    private ServiceProvider provider(Long id) {
        return providers.findById(id).filter(ServiceProvider::isActive).orElseThrow(() -> new NotFoundException("Provider " + id + " not found"));
    }
}
