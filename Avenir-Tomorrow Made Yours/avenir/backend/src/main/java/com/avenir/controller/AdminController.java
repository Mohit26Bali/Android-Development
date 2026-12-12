package com.avenir.controller;

import com.avenir.dto.AccountResponse;
import com.avenir.dto.AdminTransactionResponse;
import com.avenir.dto.CustomerResponse;
import com.avenir.service.AdminService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** The admin endpoints. SecurityConfig lets only ADMIN reach /api/admin/**. */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    // GET /api/admin/customers
    @GetMapping("/customers")
    public List<CustomerResponse> customers() {
        return adminService.getCustomers();
    }

    // GET /api/admin/accounts
    @GetMapping("/accounts")
    public List<AccountResponse> accounts() {
        return adminService.getAccounts();
    }

    // GET /api/admin/transactions
    @GetMapping("/transactions")
    public List<AdminTransactionResponse> transactions() {
        return adminService.getTransactions();
    }
}
