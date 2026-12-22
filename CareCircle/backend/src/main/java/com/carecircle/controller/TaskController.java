package com.carecircle.controller;

import com.carecircle.dto.*;
import com.carecircle.entity.Status;
import com.carecircle.service.TaskService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {
    private final TaskService service;

    public TaskController(TaskService service) { this.service = service; }

    private static Long uid(Jwt jwt) { return Long.valueOf(jwt.getSubject()); }

    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public TaskResponse create(@Valid @RequestBody TaskRequest r, @AuthenticationPrincipal Jwt jwt) { return service.create(uid(jwt), r); }

    /** Filters (all optional): assigneeId, status (OPEN/COMPLETED), dueDate (exact day), overdue=true. */
    @GetMapping
    public List<TaskResponse> list(@RequestParam(required = false) Long assigneeId, @RequestParam(required = false) Status status,
                                   @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dueDate,
                                   @RequestParam(defaultValue = "false") boolean overdue, @AuthenticationPrincipal Jwt jwt) {
        return service.list(uid(jwt), assigneeId, status, dueDate, overdue);
    }

    // NOTE: the literal path /summary is matched before /{id}.
    @GetMapping("/summary")
    public SummaryResponse summary(@RequestParam(required = false) Long assigneeId) { return service.summary(assigneeId); }

    @GetMapping("/{id}")
    public TaskResponse get(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) { return service.get(uid(jwt), id); }

    @GetMapping("/{id}/activity")
    public List<ActivityResponse> activity(@PathVariable Long id) { return service.activity(id); }

    @PatchMapping("/{id}/complete")
    public CompletionResponse complete(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) { return service.complete(uid(jwt), id); }

    @PatchMapping("/{id}/reopen")
    public TaskResponse reopen(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) { return service.reopen(uid(jwt), id); }

    @PatchMapping("/{id}/assign")
    public TaskResponse assign(@PathVariable Long id, @Valid @RequestBody AssignRequest r, @AuthenticationPrincipal Jwt jwt) { return service.assign(uid(jwt), id, r); }

    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) { service.delete(uid(jwt), id); }
}
