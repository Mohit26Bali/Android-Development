package com.avenir.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Hibernate adds new columns by itself but never loosens an old NOT NULL.
 * A deposit has no sender and a withdrawal has no receiver, so on a database
 * made before they existed those two columns must be made optional.
 * Running it again changes nothing.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class SchemaFixer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(SchemaFixer.class);

    private final JdbcTemplate jdbc;

    public SchemaFixer(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(String... args) {
        try {
            jdbc.execute("ALTER TABLE transactions MODIFY from_account_id BIGINT NULL");
            jdbc.execute("ALTER TABLE transactions MODIFY to_account_id BIGINT NULL");
            // MySQL froze the list of kinds when the column was made, so a new kind
            // (CARD_PAYMENT) would be refused. Plain text accepts every kind.
            jdbc.execute("ALTER TABLE transactions MODIFY kind VARCHAR(20) NULL");
        } catch (Exception e) {
            log.warn("Could not relax the transactions columns: {}", e.getMessage());
        }
    }
}
