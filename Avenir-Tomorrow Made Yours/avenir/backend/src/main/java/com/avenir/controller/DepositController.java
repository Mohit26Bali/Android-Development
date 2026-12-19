package com.avenir.controller;

import com.avenir.dto.DepositRequests.OpenDeposit;
import com.avenir.dto.DepositResponses.Deposit;
import com.avenir.dto.DepositResponses.Rate;
import com.avenir.service.DepositService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/** Fixed deposits (CUSTOMER only, see SecurityConfig). */
@RestController
@RequestMapping("/api/deposits")
public class DepositController {

    private final DepositService service;

    public DepositController(DepositService service) {
        this.service = service;
    }

    @GetMapping("/rates")
    public List<Rate> rates() {
        return service.rates();
    }

    @GetMapping
    public List<Deposit> list(Authentication auth) {
        return service.list(auth.getName());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Deposit open(Authentication auth, @Valid @RequestBody OpenDeposit request) {
        return service.open(auth.getName(), request);
    }

    @PostMapping("/{id}/close")
    public Deposit close(Authentication auth, @PathVariable Long id) {
        return service.close(auth.getName(), id);
    }
}
