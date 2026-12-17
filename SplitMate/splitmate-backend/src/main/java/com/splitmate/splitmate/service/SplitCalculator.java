package com.splitmate.splitmate.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

// The arithmetic of dividing an amount between people. No database, no Spring:
// plain numbers in, plain numbers out, so it is easy to read and to test.
//
// Money is worked out in paise (whole numbers), so the shares always add up
// to the total exactly. Every method answers in the same order as it was asked.
public final class SplitCalculator {

    private SplitCalculator() {
    }

    // Everyone pays the same. 100.00 among 3 is 33.34, 33.33, 33.33.
    public static List<BigDecimal> equal(BigDecimal total, int people) {
        return allocate(total, java.util.Collections.nCopies(people, BigDecimal.ONE));
    }

    // Each person's amount is typed in; they must add up to the total.
    public static List<BigDecimal> byAmounts(BigDecimal total, List<BigDecimal> amounts) {
        BigDecimal sum = amounts.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        if (sum.compareTo(total) != 0) {
            throw new IllegalArgumentException("The amounts add up to "
                    + sum.setScale(2, RoundingMode.HALF_UP).toPlainString()
                    + ", not " + total.setScale(2, RoundingMode.HALF_UP).toPlainString());
        }
        return allocate(total, amounts); // already exact, and checked for positives
    }

    // Each person's percentage is typed in; they must add up to 100.
    public static List<BigDecimal> byPercent(BigDecimal total, List<BigDecimal> percents) {
        BigDecimal sum = percents.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        if (sum.compareTo(BigDecimal.valueOf(100)) != 0) {
            throw new IllegalArgumentException("The percentages add up to "
                    + sum.stripTrailingZeros().toPlainString() + "%, not 100%");
        }
        return allocate(total, percents);
    }

    // Each person has a number of shares, e.g. 2, 1 and 1: they pay 2/4, 1/4, 1/4.
    public static List<BigDecimal> byShares(BigDecimal total, List<BigDecimal> shares) {
        return allocate(total, shares);
    }

    // Divides the total in proportion to the weights, in whole paise.
    // Each person gets the rounded-down amount; the paise left over go one each
    // to the people whose exact amount had the biggest fraction (largest remainder).
    private static List<BigDecimal> allocate(BigDecimal total, List<BigDecimal> weights) {
        long totalPaise = total.movePointRight(2).longValueExact();
        BigDecimal weightSum = weights.stream().reduce(BigDecimal.ZERO, BigDecimal::add);

        int n = weights.size();
        long[] paise = new long[n];
        BigDecimal[] fraction = new BigDecimal[n];
        long given = 0;

        for (int i = 0; i < n; i++) {
            BigDecimal exact = BigDecimal.valueOf(totalPaise)
                    .multiply(weights.get(i))
                    .divide(weightSum, 20, RoundingMode.HALF_EVEN);
            BigDecimal floor = exact.setScale(0, RoundingMode.DOWN);
            paise[i] = floor.longValueExact();
            fraction[i] = exact.subtract(floor);
            given += paise[i];
        }

        // people with the biggest fraction first; a tie goes to the earlier person
        List<Integer> order = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            order.add(i);
        }
        order.sort(Comparator
                .comparing((Integer i) -> fraction[i]).reversed()
                .thenComparing(i -> i));

        for (int k = 0; k < totalPaise - given; k++) {
            paise[order.get(k)]++;
        }

        List<BigDecimal> result = new ArrayList<>();
        for (long value : paise) {
            if (value < 1) {
                throw new IllegalArgumentException("Amount is too small to split");
            }
            result.add(BigDecimal.valueOf(value, 2));
        }
        return result;
    }
}
