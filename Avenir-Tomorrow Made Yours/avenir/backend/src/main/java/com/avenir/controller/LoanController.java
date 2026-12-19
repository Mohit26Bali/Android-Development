package com.avenir.controller;

import com.avenir.dto.DepositRequests.ApplyLoan;
import com.avenir.dto.DepositRequests.PayInstallment;
import com.avenir.dto.DepositResponses.EmiQuote;
import com.avenir.dto.DepositResponses.LoanTypeInfo;
import com.avenir.dto.DepositResponses.LoanView;
import com.avenir.service.LoanService;
import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/** Loans (CUSTOMER only, see SecurityConfig). */
@RestController
@RequestMapping("/api/loans")
public class LoanController {

    private final LoanService service;

    public LoanController(LoanService service) {
        this.service = service;
    }

    // GET /api/loans/types : the kinds of loan, with their rates and limits
    @GetMapping("/types")
    public List<LoanTypeInfo> types() {
        return service.types();
    }

    // GET /api/loans/emi?type=HOME&amount=20000&months=12 : the installment before applying
    @GetMapping("/emi")
    public EmiQuote quote(@RequestParam(required = false) String type,
                          @RequestParam BigDecimal amount, @RequestParam int months) {
        return service.quote(type, amount, months);
    }

    @GetMapping
    public List<LoanView> list(Authentication auth) {
        return service.list(auth.getName());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LoanView apply(Authentication auth, @Valid @RequestBody ApplyLoan request) {
        return service.apply(auth.getName(), request);
    }

    @PostMapping("/{id}/pay")
    public LoanView pay(Authentication auth, @PathVariable Long id, @Valid @RequestBody PayInstallment request) {
        return service.payInstallment(auth.getName(), id, request);
    }
}
