package com.eventhive.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.server.ResponseStatusException;

import com.eventhive.dto.request.EventRequest;
import com.eventhive.dto.request.RegistrationRequest;
import com.eventhive.entity.AppUser;
import com.eventhive.entity.EventCategory;
import com.eventhive.entity.RegistrationStatus;
import com.eventhive.entity.Role;
import com.eventhive.repository.AppUserRepository;
import com.eventhive.repository.EventRepository;
import com.eventhive.repository.RegistrationRepository;

/** Many people at the same moment. Not rolled back, because it needs real transactions; it cleans up after itself. */
@SpringBootTest
@ActiveProfiles("test")
class LastSeatRaceTest {

    private static final int PEOPLE = 8;

    @Autowired EventService events;
    @Autowired RegistrationService registrations;
    @Autowired AppUserRepository users;
    @Autowired EventRepository eventTable;
    @Autowired RegistrationRepository registrationTable;

    @Test
    void seatsAreNeverGivenTwice() throws Exception {
        long organiser = users.findByEmail("organiser@eventhive.test").orElseThrow().getId();
        List<AppUser> people = new ArrayList<>();
        List<Long> made = new ArrayList<>();
        for (int i = 0; i < PEOPLE; i++) {
            people.add(users.save(new AppUser("P" + i, "race%d@example.com".formatted(i), "-", Role.PARTICIPANT, Instant.now())));
        }
        try {
            for (int round = 0; round < 5; round++) {
                Instant start = Instant.now().plusSeconds(90_000);
                long event = events.create(organiser, new EventRequest("Race", EventCategory.SPORTS, null, "Hall", start, start.plusSeconds(60), 3)).id();
                made.add(event);

                assertThat(together(people.stream().map(p -> join(p, event, p.getEmail(), false)).toList())).containsOnly(201, 409)
                        .satisfies(r -> assertThat(Collections.frequency(r, 201)).isEqualTo(3));
                assertThat(events.get(null, event).seatsTaken()).isEqualTo(3);

                // Everybody else waits; then all three give their seat back at once, and three others get exactly those
                together(people.stream().map(p -> join(p, event, p.getEmail(), true)).toList());
                List<Callable<Integer>> leaving = people.stream().map(p -> registrations.mine(p.getId(), null).get(0))
                        .filter(r -> r.status() == RegistrationStatus.ACTIVE)
                        .map(r -> (Callable<Integer>) () -> {
                            registrations.cancel(ownerOf(people, r.contact()), r.id());
                            return 200;
                        }).toList();
                assertThat(together(leaving)).containsExactly(200, 200, 200);
                assertThat(events.get(null, event)).satisfies(e -> {
                    assertThat(e.seatsTaken()).isEqualTo(3);
                    assertThat(e.waiting()).isEqualTo(2);
                });

                // The same contact from two accounts
                long second = events.create(organiser, new EventRequest("Race", EventCategory.SPORTS, null, "Hall", start, start.plusSeconds(60), 9)).id();
                made.add(second);
                assertThat(together(people.stream().map(p -> join(p, second, "9820011111", false)).toList()))
                        .satisfies(r -> assertThat(Collections.frequency(r, 201)).isEqualTo(1));
                // The next round starts with an empty list again
                made.forEach(id -> registrationTable.deleteAll(registrationTable.findAll().stream().filter(r -> r.getEvent().getId().equals(id)).toList()));
            }
        } finally {
            registrationTable.deleteAll(registrationTable.findAll().stream().filter(r -> made.contains(r.getEvent().getId())).toList());
            eventTable.deleteAllById(made);
            users.deleteAll(people);
        }
    }

    private static Long ownerOf(List<AppUser> people, String email) {
        return people.stream().filter(p -> p.getEmail().equals(email)).findFirst().orElseThrow().getId();
    }

    private Callable<Integer> join(AppUser p, long event, String contact, boolean waitlist) {
        return () -> {
            try {
                registrations.register(p.getId(), event, new RegistrationRequest(p.getName(), contact, null, waitlist, null));
                return 201;
            } catch (ResponseStatusException e) {
                return e.getStatusCode().value();
            }
        };
    }

    private static List<Integer> together(List<Callable<Integer>> tasks) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(tasks.size());
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> answers = tasks.stream().map(t -> pool.submit(() -> {
            start.await();
            return t.call();
        })).toList();
        start.countDown();
        List<Integer> results = new ArrayList<>();
        for (Future<Integer> answer : answers) {
            results.add(answer.get());
        }
        pool.shutdown();
        return results;
    }
}
