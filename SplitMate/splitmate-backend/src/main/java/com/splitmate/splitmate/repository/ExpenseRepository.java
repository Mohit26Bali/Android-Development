package com.splitmate.splitmate.repository;

import com.splitmate.splitmate.entity.Expense;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    // The group's expenses, newest first
    List<Expense> findByGroupIdOrderByExpenseDateDescIdDesc(Long groupId);
}
