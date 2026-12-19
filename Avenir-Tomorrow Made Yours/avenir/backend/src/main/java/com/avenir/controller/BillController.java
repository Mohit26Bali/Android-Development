package com.avenir.controller;

import com.avenir.dto.BillDtos.Category;
import com.avenir.dto.BillDtos.Pay;
import com.avenir.dto.TransactionResponse;
import com.avenir.service.BillService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/** Bill payments (CUSTOMER only, see SecurityConfig). */
@RestController
@RequestMapping("/api/bills")
public class BillController {

    private final BillService service;

    public BillController(BillService service) {
        this.service = service;
    }

    @GetMapping("/categories")
    public List<Category> categories() {
        return service.categories();
    }

    @PostMapping("/pay")
    public TransactionResponse pay(Authentication auth, @Valid @RequestBody Pay request) {
        return service.pay(auth.getName(), request);
    }
}
