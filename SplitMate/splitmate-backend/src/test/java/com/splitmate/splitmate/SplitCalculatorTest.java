package com.splitmate.splitmate;

import com.splitmate.splitmate.service.SplitCalculator;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

// Plain unit tests: no Spring, no database
class SplitCalculatorTest {

    private static BigDecimal d(String value) {
        return new BigDecimal(value);
    }

    private static List<BigDecimal> list(String... values) {
        return java.util.Arrays.stream(values).map(SplitCalculatorTest::d).toList();
    }

    private static BigDecimal sum(List<BigDecimal> amounts) {
        return amounts.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    @Test
    void equalSplitKeepsEveryPaisa() {
        assertEquals(list("33.34", "33.33", "33.33"), SplitCalculator.equal(d("100"), 3));
        assertEquals(list("16.67", "16.67", "16.66"), SplitCalculator.equal(d("50"), 3));
        assertEquals(list("50.00", "50.00"), SplitCalculator.equal(d("100"), 2));
    }

    @Test
    void exactAmountsMustAddUp() {
        assertEquals(list("70.00", "30.00"),
                SplitCalculator.byAmounts(d("100"), list("70", "30")));

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> SplitCalculator.byAmounts(d("100"), list("70", "20")));
        assertEquals("The amounts add up to 90.00, not 100.00", error.getMessage());
    }

    @Test
    void percentagesMustAddUpTo100() {
        assertEquals(list("60.00", "40.00"),
                SplitCalculator.byPercent(d("100"), list("60", "40")));
        assertEquals(list("33.33", "33.33", "33.34"),
                SplitCalculator.byPercent(d("100"), list("33.33", "33.33", "33.34")));

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> SplitCalculator.byPercent(d("100"), list("33.33", "33.33", "33.33")));
        assertEquals("The percentages add up to 99.99%, not 100%", error.getMessage());
    }

    @Test
    void sharesAreDividedInProportion() {
        assertEquals(list("50.00", "25.00", "25.00"),
                SplitCalculator.byShares(d("100"), list("2", "1", "1")));
        // 100 / 3 shares does not divide: the spare paisa goes to the first
        assertEquals(list("33.34", "33.33", "33.33"),
                SplitCalculator.byShares(d("100"), list("1", "1", "1")));
    }

    @Test
    void sharesAlwaysAddUpToTheTotal() {
        for (String total : List.of("1.00", "99.99", "1234.56", "100000.01")) {
            for (List<BigDecimal> weights : List.of(list("1", "1", "1"),
                    list("3", "2"), list("1", "1", "1", "1", "1", "1", "1"),
                    list("0.5", "1.5", "7"))) {
                assertEquals(d(total).setScale(2),
                        sum(SplitCalculator.byShares(d(total), weights)),
                        total + " among " + weights);
            }
        }
    }

    @Test
    void sevenPaiseAmongSevenPeopleGivesOneEach() {
        assertEquals(list("0.01", "0.01", "0.01", "0.01", "0.01", "0.01", "0.01"),
                SplitCalculator.equal(d("0.07"), 7));
    }

    @Test
    void anAmountTooSmallToShareIsRefused() {
        assertThrows(IllegalArgumentException.class,
                () -> SplitCalculator.equal(d("0.01"), 3));
    }
}
