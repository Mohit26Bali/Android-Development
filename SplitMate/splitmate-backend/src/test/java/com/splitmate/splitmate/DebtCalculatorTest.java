package com.splitmate.splitmate;

import com.splitmate.splitmate.service.DebtCalculator;
import com.splitmate.splitmate.service.DebtCalculator.Transfer;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

// Plain unit tests: no Spring, no database
class DebtCalculatorTest {

    private static BigDecimal d(String value) {
        return new BigDecimal(value);
    }

    // balances: id, amount, id, amount, ...
    private static Map<Long, BigDecimal> balances(Object... pairs) {
        Map<Long, BigDecimal> map = new LinkedHashMap<>();
        for (int i = 0; i < pairs.length; i += 2) {
            map.put(((Number) pairs[i]).longValue(), d(pairs[i + 1].toString()));
        }
        return map;
    }

    @Test
    void nobodyOwesAnythingWhenAllAreSettled() {
        assertEquals(List.of(),
                DebtCalculator.simplify(balances(1, "0", 2, "0", 3, "0")));
    }

    @Test
    void oneDebtorPaysOneCreditor() {
        assertEquals(List.of(new Transfer(2L, 1L, d("50.00"))),
                DebtCalculator.simplify(balances(1, "50.00", 2, "-50.00")));
    }

    @Test
    void aChainOfDebtsBecomesOnePayment() {
        // A owes B 100 and B owes C 100: B is even, so A simply pays C
        assertEquals(List.of(new Transfer(1L, 3L, d("100.00"))),
                DebtCalculator.simplify(balances(1, "-100.00", 2, "0", 3, "100.00")));
    }

    @Test
    void severalDebtorsPayTheBiggestCreditorFirst() {
        // Mohit is owed 200; Rahul and Abhinandan owe 100 each
        List<Transfer> result = DebtCalculator.simplify(
                balances(1, "200", 2, "-100", 3, "-100", 4, "0"));
        assertEquals(List.of(new Transfer(2L, 1L, d("100")),
                new Transfer(3L, 1L, d("100"))), result);
    }

    @Test
    void aDebtIsSplitAcrossCreditorsWhenItIsBiggerThanEach() {
        // C owes 150; A is owed 100 and B is owed 50
        List<Transfer> result = DebtCalculator.simplify(
                balances(1, "100", 2, "50", 3, "-150"));
        assertEquals(List.of(new Transfer(3L, 1L, d("100")),
                new Transfer(3L, 2L, d("50"))), result);
    }

    @Test
    void paymentsExactlyClearEveryBalanceWithAtMostNMinusOneOfThem() {
        Map<Long, BigDecimal> start = balances(
                1, "319.99", 2, "-184.99", 3, "-135.00", 4, "0.50", 5, "-0.50");

        List<Transfer> result = DebtCalculator.simplify(start);

        // apply the payments: everyone should end up at exactly zero
        Map<Long, BigDecimal> after = new LinkedHashMap<>(start);
        for (Transfer t : result) {
            after.merge(t.from(), t.amount(), BigDecimal::add);
            after.merge(t.to(), t.amount().negate(), BigDecimal::add);
        }
        after.values().forEach(left -> assertEquals(0, left.signum()));
        assertTrue(result.size() <= start.size() - 1);
    }
}
