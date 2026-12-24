package com.campusconnect.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.server.ResponseStatusException;

import com.campusconnect.dto.request.ClaimRequest;
import com.campusconnect.dto.request.ReportRequest;
import com.campusconnect.entity.ClaimStatus;
import com.campusconnect.entity.ItemCategory;
import com.campusconnect.entity.ReportType;
import com.campusconnect.repository.AppUserRepository;
import com.campusconnect.repository.LocationRepository;

/** Two people at the desk approve different claims at the same moment. Not rolled back, because it needs real transactions. */
@SpringBootTest
@ActiveProfiles("test")
class ApproveRaceTest {

    @Autowired ItemService items;
    @Autowired ClaimService claims;
    @Autowired LocationRepository locations;
    @Autowired AppUserRepository users;

    @Test
    void onlyOneOwner() throws Exception {
        long desk = users.findByEmail("desk@campusconnect.test").orElseThrow().getId();
        long place = locations.findAll().get(0).getId();
        for (int round = 0; round < 5; round++) {
            long item = items.report(null, new ReportRequest(ReportType.FOUND, "Race keys", ItemCategory.KEYS, null, place,
                    LocalDate.now(ZoneId.of("Asia/Kolkata")), null, null, null, null, null)).item().id();
            List<Long> all = new ArrayList<>();
            for (int i = 0; i < 6; i++) {
                all.add(claims.submit(null, item, new ClaimRequest("Person " + i, "900000200" + i, "Mine", null, null)).claim().id());
            }
            ExecutorService pool = Executors.newFixedThreadPool(all.size());
            CountDownLatch start = new CountDownLatch(1);
            List<Future<Integer>> answers = new ArrayList<>();
            for (Long claim : all) {
                answers.add(pool.submit(() -> {
                    start.await();
                    try {
                        claims.review(desk, claim, ClaimStatus.APPROVED, null);
                        return 200;
                    } catch (ResponseStatusException e) {
                        return e.getStatusCode().value();
                    }
                }));
            }
            start.countDown();
            List<Integer> results = new ArrayList<>();
            for (Future<Integer> answer : answers) {
                results.add(answer.get());
            }
            pool.shutdown();
            assertThat(results).containsOnlyOnce(200).containsOnly(200, 409);
            assertThat(claims.forItem(desk, item).stream().map(c -> c.status())).containsOnlyOnce(ClaimStatus.APPROVED).doesNotContain(ClaimStatus.SUBMITTED);
        }
    }
}
