package com.avenir.controller;

import com.avenir.dto.GoalDtos.Create;
import com.avenir.dto.GoalDtos.Move;
import com.avenir.dto.GoalDtos.View;
import com.avenir.service.GoalService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/** Savings goals (CUSTOMER only, see SecurityConfig). */
@RestController
@RequestMapping("/api/goals")
public class GoalController {

    private final GoalService service;

    public GoalController(GoalService service) {
        this.service = service;
    }

    @GetMapping
    public List<View> list(Authentication auth) {
        return service.list(auth.getName());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public View create(Authentication auth, @Valid @RequestBody Create request) {
        return service.create(auth.getName(), request);
    }

    @PostMapping("/{id}/add")
    public View add(Authentication auth, @PathVariable Long id, @Valid @RequestBody Move request) {
        return service.add(auth.getName(), id, request);
    }

    @PostMapping("/{id}/withdraw")
    public View withdraw(Authentication auth, @PathVariable Long id, @Valid @RequestBody Move request) {
        return service.withdraw(auth.getName(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(Authentication auth, @PathVariable Long id) {
        service.delete(auth.getName(), id);
    }
}
