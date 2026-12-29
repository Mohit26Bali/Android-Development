package com.venuehub;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilitySlot;

import static org.assertj.core.api.Assertions.assertThat;

/** VH-04: concurrent attempts to reserve the same slot cannot both succeed; the loser gets a conflict. */
class ConcurrencyTest extends ApiTestSupport {

    @Test
    @DisplayName("eight members booking the same slot at the same moment: exactly one wins, seven get 409")
    void onlyOneWinner() throws Exception {
        Facility f = makeFacility();
        FacilitySlot slot = slotAt(f, daysAhead(7), 14);
        List<String> tokens = new ArrayList<>();
        for (int i = 0; i < 8; i++) tokens.add(memberToken());

        ExecutorService pool = Executors.newFixedThreadPool(8);
        CountDownLatch ready = new CountDownLatch(8);
        CountDownLatch go = new CountDownLatch(1);
        List<Future<Integer>> results = new ArrayList<>();
        for (String token : tokens) {
            Callable<Integer> attempt = () -> {
                ready.countDown();
                go.await();
                return book(token, slot).getResponse().getStatus();
            };
            results.add(pool.submit(attempt));
        }
        ready.await();
        go.countDown();
        int created = 0;
        int conflicts = 0;
        for (Future<Integer> r : results) {
            int code = r.get();
            if (code == 201) created++;
            else if (code == 409) conflicts++;
        }
        pool.shutdown();
        assertThat(created).as("exactly one reservation is created").isEqualTo(1);
        assertThat(conflicts).as("everyone else is told it was taken").isEqualTo(7);
    }

    @Test
    @DisplayName("the same member tapping 'book' twice quickly cannot hold the slot twice")
    void doubleTapByOneMember() throws Exception {
        Facility f = makeFacility();
        FacilitySlot slot = slotAt(f, daysAhead(7), 15);
        String member = memberToken();
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch go = new CountDownLatch(1);
        List<Future<Integer>> results = new ArrayList<>();
        for (int i = 0; i < 2; i++) {
            results.add(pool.submit(() -> {
                go.await();
                return book(member, slot).getResponse().getStatus();
            }));
        }
        go.countDown();
        int created = 0;
        for (Future<Integer> r : results) if (r.get() == 201) created++;
        pool.shutdown();
        assertThat(created).isEqualTo(1);
    }
}
