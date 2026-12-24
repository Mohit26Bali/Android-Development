package com.greencollect.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.server.ResponseStatusException;

import com.greencollect.dto.request.BookRequest;
import com.greencollect.entity.AppUser;
import com.greencollect.entity.PickupDay;
import com.greencollect.entity.QuantityUnit;
import com.greencollect.entity.Role;
import com.greencollect.repository.AppUserRepository;
import com.greencollect.repository.PickupDayRepository;
import com.greencollect.repository.WasteCategoryRepository;

/** Many people press "Book" at the same moment. Not rolled back like the other tests, so it cleans up itself. */
@SpringBootTest
@ActiveProfiles("test")
class LastPlaceTest {

    @Autowired BookingService bookings;
    @Autowired AppUserRepository users;
    @Autowired PickupDayRepository days;
    @Autowired WasteCategoryRepository categories;
    @Autowired JdbcTemplate sql;
    @Autowired Clock clock;

    @Test
    void theLastPlacesAreGivenOnce() throws Exception {
        LocalDate date = LocalDate.now(clock).plusDays(60);
        var society = users.findByEmail("manager@greencollect.test").orElseThrow().getSociety();
        PickupDay day = days.save(new PickupDay(society, date, users.findByEmail("collector@greencollect.test").orElseThrow(), 3));
        Long paper = categories.findByActiveTrueOrderById().get(0).getId();
        var pool = Executors.newFixedThreadPool(10);
        var start = new CountDownLatch(1);
        List<Future<Integer>> answers = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            Long user = users.save(new AppUser("Racer", "racer" + i + "@example.com", "x", Role.RESIDENT, society, "A-" + i, "9000000000", Instant.now())).getId();
            answers.add(pool.submit(() -> {
                start.await();
                try {
                    bookings.book(user, new BookRequest(null, null, "A", "Powai", date, BigDecimal.ONE, QuantityUnit.BAGS, null,
                            List.of(new BookRequest.Item(paper, null, null)), null, null, null, null));
                    return 201;
                } catch (ResponseStatusException e) {
                    return e.getStatusCode().value();
                }
            }));
        }
        start.countDown();
        List<Integer> codes = new ArrayList<>();
        for (Future<Integer> a : answers) {
            codes.add(a.get());
        }
        pool.shutdown();
        assertThat(codes).containsOnly(201, 409);
        assertThat(codes.stream().filter(c -> c == 201)).hasSize(3);
        assertThat(sql.queryForObject("select count(*) from collection_requests where pickup_day_id = ?", Integer.class, day.getId())).isEqualTo(3);
    }

    @AfterEach
    void cleanUp() {
        String mine = "(select id from collection_requests where requester_id in (select id from users where email like 'racer%'))";
        sql.update("delete from collection_status_history where request_id in " + mine);
        sql.update("delete from collection_request_items where request_id in " + mine);
        sql.update("delete from collection_requests where requester_id in (select id from users where email like 'racer%')");
        sql.update("delete from users where email like 'racer%'");
        sql.update("delete from pickup_days");
    }
}
