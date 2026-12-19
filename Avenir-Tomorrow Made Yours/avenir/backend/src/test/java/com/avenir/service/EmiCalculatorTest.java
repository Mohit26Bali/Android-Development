package com.avenir.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class EmiCalculatorTest {

    @Test
    void emiMatchesTheKnownFormulaResult() {
        // 100000 at 12% a year for 12 months: the classic 8884.88
        assertEquals(new BigDecimal("8884.88"),
                EmiCalculator.emi(new BigDecimal("100000"), new BigDecimal("12"), 12));
    }

    @Test
    void zeroInterestJustDividesTheAmount() {
        assertEquals(new BigDecimal("500.00"),
                EmiCalculator.emi(new BigDecimal("6000"), BigDecimal.ZERO, 12));
    }

    @Test
    void totalPayableIsAtLeastTheAmountBorrowed() {
        BigDecimal emi = EmiCalculator.emi(new BigDecimal("20000"), new BigDecimal("10.5"), 24);
        BigDecimal total = EmiCalculator.totalPayable(emi, 24);
        assertEquals(true, total.compareTo(new BigDecimal("20000")) > 0);
    }

    @Test
    void fixedDepositUsesSimpleInterest() {
        // 10000 at 6% for 12 months = 600 interest
        assertEquals(new BigDecimal("10600.00"),
                EmiCalculator.maturityAmount(new BigDecimal("10000"), new BigDecimal("6"), 12));
        // and half a year pays half
        assertEquals(new BigDecimal("10300.00"),
                EmiCalculator.maturityAmount(new BigDecimal("10000"), new BigDecimal("6"), 6));
    }
}
