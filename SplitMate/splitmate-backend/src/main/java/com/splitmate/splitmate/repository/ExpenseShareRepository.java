package com.splitmate.splitmate.repository;

import com.splitmate.splitmate.entity.ExpenseShare;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ExpenseShareRepository extends JpaRepository<ExpenseShare, Long> {

    // Who shares this expense (for the details screen)
    List<ExpenseShare> findByExpenseId(Long expenseId);

    // Everything this member has a share in (for balances)
    List<ExpenseShare> findByMemberId(Long memberId);

    void deleteByExpenseId(Long expenseId);
}
