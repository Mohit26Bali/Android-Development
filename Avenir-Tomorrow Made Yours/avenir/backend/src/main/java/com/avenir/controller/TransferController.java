package com.avenir.controller;

import com.avenir.dto.TransferRequest;
import com.avenir.dto.TransferResponse;
import com.avenir.service.TransferService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The transfer endpoint (CUSTOMER only). */
@RestController
@RequestMapping("/api/transfers")
public class TransferController {

    private final TransferService transferService;

    public TransferController(TransferService transferService) {
        this.transferService = transferService;
    }

    // POST /api/transfers
    @PostMapping
    public TransferResponse transfer(Authentication authentication,
                                     @Valid @RequestBody TransferRequest request) {
        return transferService.transfer(authentication.getName(), request);
    }
}
