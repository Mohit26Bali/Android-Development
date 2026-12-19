package com.avenir.service;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;

/**
 * The loan and deposit maths, kept apart from the database so it can be tested
 * on its own.
 *
 * EMI = P x r x (1 + r)^n / ((1 + r)^n - 1)
 *   P = amount borrowed, r = monthly rate (annual % / 12 / 100), n = months
 */
public final class EmiCalculator {

    private static final MathContext MC = new MathContext(20, RoundingMode.HALF_UP);

    private EmiCalculator() {}

    public static BigDecimal emi(BigDecimal principal, BigDecimal annualPercent, int months) {
        if (annualPercent.signum() == 0) {
            return principal.divide(BigDecimal.valueOf(months), 2, RoundingMode.HALF_UP);
        }
        BigDecimal r = annualPercent.divide(BigDecimal.valueOf(1200), MC);
        BigDecimal growth = BigDecimal.ONE.add(r).pow(months, MC); // (1 + r)^n
        BigDecimal emi = principal.multiply(r, MC).multiply(growth, MC)
                .divide(growth.subtract(BigDecimal.ONE), MC);
        return emi.setScale(2, RoundingMode.HALF_UP);
    }

    /** What the customer pays in all: the installment times the months. */
    public static BigDecimal totalPayable(BigDecimal emi, int months) {
        return emi.multiply(BigDecimal.valueOf(months));
    }

    /** Fixed deposit: simple interest, principal x rate x months / 1200. */
    public static BigDecimal maturityAmount(BigDecimal principal, BigDecimal annualPercent, int months) {
        BigDecimal interest = principal.multiply(annualPercent).multiply(BigDecimal.valueOf(months))
                .divide(BigDecimal.valueOf(1200), 2, RoundingMode.HALF_UP);
        return principal.add(interest).setScale(2, RoundingMode.HALF_UP);
    }
}
