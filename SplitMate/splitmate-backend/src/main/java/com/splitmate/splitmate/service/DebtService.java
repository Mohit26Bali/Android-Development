package com.splitmate.splitmate.service;

import com.splitmate.splitmate.dto.BalanceResponse;
import com.splitmate.splitmate.dto.DebtResponse;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

// Who should pay whom, worked out from the group's balances
@Service
public class DebtService {

    private final BalanceService balanceService;

    public DebtService(BalanceService balanceService) {
        this.balanceService = balanceService;
    }

    public List<DebtResponse> debts(Long groupId) {
        List<BalanceResponse> balances = balanceService.getBalances(groupId);

        Map<Long, BigDecimal> amounts = new LinkedHashMap<>();
        Map<Long, String> names = balances.stream().collect(Collectors.toMap(
                BalanceResponse::memberId, BalanceResponse::memberName));
        balances.forEach(b -> amounts.put(b.memberId(), b.balance()));

        // the arithmetic is in DebtCalculator; this adds the names
        return DebtCalculator.simplify(amounts).stream()
                .map(t -> new DebtResponse(t.from(), names.get(t.from()),
                        t.to(), names.get(t.to()), t.amount()))
                .toList();
    }
}
