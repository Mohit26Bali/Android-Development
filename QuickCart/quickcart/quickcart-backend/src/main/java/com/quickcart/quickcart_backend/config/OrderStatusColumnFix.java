package com.quickcart.quickcart_backend.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;

// Older databases created orders.status as a MySQL ENUM with only the first
// five statuses. Hibernate's automatic update never changes an existing
// column, so the new payment statuses (PENDING_PAYMENT, PAYMENT_FAILED)
// would be refused with "Data truncated". This turns that column into plain
// text. It keeps every value and does nothing if the column is already text,
// so it is safe to run on every start.
@Configuration
public class OrderStatusColumnFix {

    private static final Logger log = LoggerFactory.getLogger(OrderStatusColumnFix.class);

    @Bean
    public ApplicationRunner fixOrderStatusColumn(JdbcTemplate jdbc) {
        return args -> {
            List<String> types = jdbc.queryForList(
                    "select data_type from information_schema.columns "
                            + "where table_schema = database() "
                            + "and table_name = 'orders' and column_name = 'status'",
                    String.class);

            if (!types.isEmpty() && "enum".equalsIgnoreCase(types.get(0))) {
                jdbc.execute("alter table orders modify column status varchar(20) not null");
                log.info("orders.status was an ENUM: changed to VARCHAR(20) "
                        + "so payment statuses can be stored");
            }
        };
    }

    // Same story for payments.status: the table was first created with a
    // CHECK that only allows CREATED, VERIFIED and FAILED, so the new
    // INITIATING status would be refused. Drop that check (the application
    // already only writes valid values). Does nothing if there is none.
    @Bean
    public ApplicationRunner fixPaymentStatusCheck(JdbcTemplate jdbc) {
        return args -> {
            List<String> checks = jdbc.queryForList(
                    "select tc.constraint_name from information_schema.table_constraints tc "
                            + "join information_schema.check_constraints cc "
                            + "on cc.constraint_schema = tc.constraint_schema "
                            + "and cc.constraint_name = tc.constraint_name "
                            + "where tc.table_schema = database() "
                            + "and tc.table_name = 'payments' "
                            + "and tc.constraint_type = 'CHECK' "
                            + "and cc.check_clause like '%status%'",
                    String.class);

            for (String name : checks) {
                if (name.matches("[A-Za-z0-9_]+")) {
                    jdbc.execute("alter table payments drop check " + name);
                    log.info("payments.status had a CHECK that blocks new payment "
                            + "statuses: removed {}", name);
                }
            }
        };
    }
}
