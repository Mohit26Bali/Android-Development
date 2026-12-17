package com.splitmate.splitmate.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

// Turns everyone's net balance into a short list of "who pays whom".
// Plain numbers in, plain numbers out: no database, no Spring.
//
// Example: A owes B 100 and B owes C 100. B's net balance is 0, so the whole
// group is settled by ONE payment: A pays C 100.
public final class DebtCalculator {

    // "from" pays "to" this amount
    public record Transfer(Long from, Long to, BigDecimal amount) {
    }

    private DebtCalculator() {
    }

    // balances: member id -> net balance (positive: is owed, negative: owes).
    // They must add up to zero, which they do when they come from the expenses.
    //
    // Method: the person who owes most pays the person who is owed most, as much
    // as they can; then whoever is left carries on. Each payment clears at least
    // one person, so with n people it takes at most n - 1 payments.
    public static List<Transfer> simplify(Map<Long, BigDecimal> balances) {
        // biggest first; the lower id first when equal, so the answer is stable
        Comparator<Map.Entry<Long, BigDecimal>> biggest = Map.Entry
                .<Long, BigDecimal>comparingByValue().reversed()
                .thenComparing(Map.Entry.comparingByKey());

        List<Map.Entry<Long, BigDecimal>> owed = new ArrayList<>();   // creditors
        List<Map.Entry<Long, BigDecimal>> owing = new ArrayList<>();  // debtors
        for (Map.Entry<Long, BigDecimal> entry : balances.entrySet()) {
            if (entry.getValue().signum() > 0) {
                owed.add(new java.util.AbstractMap.SimpleEntry<>(entry));
            } else if (entry.getValue().signum() < 0) {
                owing.add(new java.util.AbstractMap.SimpleEntry<>(
                        entry.getKey(), entry.getValue().negate()));
            }
        }

        List<Transfer> transfers = new ArrayList<>();
        while (!owed.isEmpty() && !owing.isEmpty()) {
            owed.sort(biggest);
            owing.sort(biggest);

            Map.Entry<Long, BigDecimal> creditor = owed.get(0);
            Map.Entry<Long, BigDecimal> debtor = owing.get(0);
            BigDecimal amount = creditor.getValue().min(debtor.getValue());

            transfers.add(new Transfer(debtor.getKey(), creditor.getKey(), amount));

            creditor.setValue(creditor.getValue().subtract(amount));
            debtor.setValue(debtor.getValue().subtract(amount));
            if (creditor.getValue().signum() == 0) {
                owed.remove(0);
            }
            if (debtor.getValue().signum() == 0) {
                owing.remove(0);
            }
        }
        return transfers;
    }
}
