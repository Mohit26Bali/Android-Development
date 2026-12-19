package com.avenir.controller;

import com.avenir.dto.SupportDtos.Send;
import com.avenir.dto.SupportDtos.View;
import com.avenir.service.SupportService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/** Contact us (CUSTOMER only, see SecurityConfig). */
@RestController
@RequestMapping("/api/support")
public class SupportController {

    private final SupportService service;

    public SupportController(SupportService service) {
        this.service = service;
    }

    @GetMapping
    public List<View> list(Authentication auth) {
        return service.list(auth.getName());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public View send(Authentication auth, @Valid @RequestBody Send request) {
        return service.send(auth.getName(), request);
    }
}
