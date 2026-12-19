package com.avenir.controller;

import com.avenir.dto.CardPaymentRequest;
import com.avenir.dto.CardResponse;
import com.avenir.dto.CardSettingsRequest;
import com.avenir.dto.TransactionResponse;
import com.avenir.service.CardService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/** The customer's debit cards (CUSTOMER only, see SecurityConfig). */
@RestController
@RequestMapping("/api/cards")
public class CardController {

    private final CardService service;

    public CardController(CardService service) {
        this.service = service;
    }

    @GetMapping
    public List<CardResponse> list(Authentication auth) {
        return service.list(auth.getName());
    }

    @PostMapping("/{id}/freeze")
    public CardResponse freeze(Authentication auth, @PathVariable Long id) {
        return service.freeze(auth.getName(), id);
    }

    @PostMapping("/{id}/unfreeze")
    public CardResponse unfreeze(Authentication auth, @PathVariable Long id) {
        return service.unfreeze(auth.getName(), id);
    }

    @PutMapping("/{id}/settings")
    public CardResponse settings(Authentication auth, @PathVariable Long id,
                                 @Valid @RequestBody CardSettingsRequest request) {
        return service.changeSettings(auth.getName(), id, request);
    }

    // A simulated purchase, so freezing and limits can be seen working
    @PostMapping("/{id}/pay")
    public TransactionResponse pay(Authentication auth, @PathVariable Long id,
                                   @Valid @RequestBody CardPaymentRequest request) {
        return service.pay(auth.getName(), id, request);
    }
}
