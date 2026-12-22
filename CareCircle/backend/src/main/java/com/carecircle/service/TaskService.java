package com.carecircle.service;

import com.carecircle.dto.*;
import com.carecircle.entity.*;
import com.carecircle.exception.*;
import com.carecircle.repository.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Everything about tasks. Permission rules (decided HERE from the member stored in the database, never from the client):
 *  - everyone in the household can SEE every task
 *  - an adult can assign a task to anyone; a child only to themselves (403 otherwise)
 *  - only the ASSIGNEE or an ADULT can complete or reopen a task
 *  - only adults can reassign; only the creator or an adult can delete
 * Business rules: new tasks always start OPEN; completing sets COMPLETED + completedAt + points and is IDEMPOTENT (repeating it
 * changes nothing); a repeating task spawns its next occurrence when completed; "overdue" means OPEN and due BEFORE today
 * (compared as plain dates in the server's local time zone).
 */
@Service
@Transactional
public class TaskService {
    /** Extra points for finishing on or before the due date. */
    public static final int ON_TIME_BONUS = 5;

    private final TaskRepository tasks;
    private final TaskActivityRepository activity;
    private final HouseholdMemberRepository members;

    public TaskService(TaskRepository tasks, TaskActivityRepository activity, HouseholdMemberRepository members) {
        this.tasks = tasks;
        this.activity = activity;
        this.members = members;
    }

    // ------------------------------------------------------------------ create

    public TaskResponse create(Long callerId, TaskRequest dto) {
        HouseholdMember caller = member(callerId);
        HouseholdMember assignee = members.findById(dto.assigneeId()).orElseThrow(() -> new ValidationFailedException("assigneeId", "That household member does not exist"));
        if (!caller.isAdult() && !assignee.getId().equals(caller.getId())) throw new ForbiddenException("Kids can only create tasks for themselves. Ask a grown-up to assign tasks to others");
        Recurrence rec = dto.recurrence() == null ? Recurrence.NONE : Recurrence.valueOf(dto.recurrence());
        boolean rotate = Boolean.TRUE.equals(dto.rotate());
        if (rotate && rec == Recurrence.NONE) throw new ValidationFailedException("rotate", "Rotation only applies to repeating tasks");

        Task t = new Task();
        t.setTitle(dto.title().trim());
        t.setDescription(dto.description() == null || dto.description().isBlank() ? null : dto.description().trim());
        t.setCategory(dto.category());
        t.setAssignee(assignee);
        t.setCreatedBy(caller);
        t.setDueDate(dto.dueDate()); // past dates are allowed so overdue tasks can be demonstrated
        t.setPriority(dto.priority() == null ? Priority.MEDIUM : Priority.valueOf(dto.priority()));
        t.setRecurrence(rec);
        t.setRotate(rotate);
        t.setStatus(Status.OPEN); // ALWAYS OPEN: the client has no say
        tasks.saveAndFlush(t);
        activity.save(new TaskActivity(t, "CREATED", "Assigned to " + assignee.getName(), caller.getName(), t.getCreatedAt()));
        return TaskResponse.of(t, caller, LocalDate.now());
    }

    // ------------------------------------------------------------------ read

    /** Open tasks first (soonest due, then highest priority), then completed tasks (most recently done first). */
    @Transactional(readOnly = true)
    public List<TaskResponse> list(Long callerId, Long assigneeId, Status status, LocalDate dueDate, boolean overdueOnly) {
        HouseholdMember caller = member(callerId);
        LocalDate today = LocalDate.now();
        List<Task> found = new ArrayList<>(tasks.search(assigneeId, status, dueDate));
        if (overdueOnly) found.removeIf(t -> !(t.getStatus() == Status.OPEN && t.getDueDate().isBefore(today)));
        Comparator<Task> order = Comparator
                .comparing((Task t) -> t.getStatus() == Status.OPEN ? 0 : 1)
                .thenComparing(t -> t.getStatus() == Status.OPEN ? t.getDueDate() : LocalDate.MAX)
                .thenComparing(t -> t.getStatus() == Status.OPEN ? -t.getPriority().ordinal() : 0)
                .thenComparing(t -> t.getCompletedAt() == null ? LocalDateTime.MIN : t.getCompletedAt(), Comparator.reverseOrder())
                .thenComparing(Task::getId);
        found.sort(order);
        return found.stream().map(t -> TaskResponse.of(t, caller, today)).toList();
    }

    @Transactional(readOnly = true)
    public TaskResponse get(Long callerId, Long id) { return TaskResponse.of(find(id), member(callerId), LocalDate.now()); }

    @Transactional(readOnly = true)
    public List<ActivityResponse> activity(Long id) {
        find(id);
        return activity.findByTaskIdOrderByCreatedAtAscIdAsc(id).stream().map(ActivityResponse::of).toList();
    }

    @Transactional(readOnly = true)
    public SummaryResponse summary(Long assigneeId) {
        LocalDate today = LocalDate.now();
        List<Task> all = tasks.search(assigneeId, null, null);
        long dueToday = all.stream().filter(t -> t.getStatus() == Status.OPEN && t.getDueDate().isEqual(today)).count();
        long overdue = all.stream().filter(t -> t.getStatus() == Status.OPEN && t.getDueDate().isBefore(today)).count();
        long open = all.stream().filter(t -> t.getStatus() == Status.OPEN).count();
        long completed = all.stream().filter(t -> t.getStatus() == Status.COMPLETED).count();
        long doneToday = all.stream().filter(t -> t.getStatus() == Status.COMPLETED && t.getCompletedAt() != null && t.getCompletedAt().toLocalDate().isEqual(today)).count();
        return new SummaryResponse(dueToday, overdue, open, completed, doneToday);
    }

    // ------------------------------------------------------------------ complete / reopen

    /**
     * Completes a task. IDEMPOTENT: if it is already completed, nothing changes, no points are awarded and the same task is
     * returned (HTTP 200 with pointsAwarded 0). Otherwise awards the priority's points plus an on-time bonus, and if the task
     * repeats, creates the next occurrence.
     */
    public CompletionResponse complete(Long callerId, Long id) {
        HouseholdMember caller = member(callerId);
        Task t = find(id);
        requireManage(caller, t, "complete");
        LocalDate today = LocalDate.now();
        if (t.getStatus() == Status.COMPLETED) return new CompletionResponse(TaskResponse.of(t, caller, today), 0, !t.getCompletedAt().toLocalDate().isAfter(t.getDueDate()), null);

        LocalDateTime now = LocalDateTime.now();
        boolean onTime = !today.isAfter(t.getDueDate());
        int pts = t.getPriority().getPoints() + (onTime ? ON_TIME_BONUS : 0);
        t.setStatus(Status.COMPLETED);
        t.setCompletedAt(now);
        t.setCompletedBy(caller);
        t.setPoints(pts);
        activity.save(new TaskActivity(t, "COMPLETED", "+" + pts + " points" + (onTime ? " (on time)" : " (late)"), caller.getName(), now));

        Task next = null;
        if (t.getRecurrence() != Recurrence.NONE) next = spawnNext(t, today, now);
        return new CompletionResponse(TaskResponse.of(t, caller, today), pts, onTime, next == null ? null : TaskResponse.of(next, caller, today));
    }

    /**
     * Reopens a completed task (its points are removed). IDEMPOTENT for a task that is already open. Blocked with a clear 409
     * when the routine has already moved on to its next occurrence.
     */
    public TaskResponse reopen(Long callerId, Long id) {
        HouseholdMember caller = member(callerId);
        Task t = find(id);
        requireManage(caller, t, "reopen");
        LocalDate today = LocalDate.now();
        if (t.getStatus() == Status.OPEN) return TaskResponse.of(t, caller, today);
        if (t.getNextTaskId() != null) throw new ConflictException("The next occurrence of this routine already exists, so this one cannot be reopened");
        t.setStatus(Status.OPEN);
        t.setCompletedAt(null);
        t.setCompletedBy(null);
        t.setPoints(0);
        activity.save(new TaskActivity(t, "REOPENED", "Points removed", caller.getName(), LocalDateTime.now()));
        return TaskResponse.of(t, caller, today);
    }

    // ------------------------------------------------------------------ reassign / delete

    public TaskResponse assign(Long callerId, Long id, AssignRequest dto) {
        HouseholdMember caller = member(callerId);
        if (!caller.isAdult()) throw new ForbiddenException("Only adults can reassign tasks");
        Task t = find(id);
        if (t.getStatus() == Status.COMPLETED) throw new ConflictException("Completed tasks cannot be reassigned");
        HouseholdMember to = members.findById(dto.assigneeId()).orElseThrow(() -> new ValidationFailedException("assigneeId", "That household member does not exist"));
        if (!to.getId().equals(t.getAssignee().getId())) {
            activity.save(new TaskActivity(t, "REASSIGNED", t.getAssignee().getName() + " to " + to.getName(), caller.getName(), LocalDateTime.now()));
            t.setAssignee(to);
        }
        return TaskResponse.of(t, caller, LocalDate.now());
    }

    public void delete(Long callerId, Long id) {
        HouseholdMember caller = member(callerId);
        Task t = find(id);
        if (!caller.isAdult() && !t.getCreatedBy().getId().equals(caller.getId())) throw new ForbiddenException("Only the person who created a task, or an adult, can delete it");
        activity.deleteAll(activity.findByTaskIdOrderByCreatedAtAscIdAsc(id));
        tasks.delete(t);
    }

    // ------------------------------------------------------------------ helpers

    /**
     * Creates the next occurrence of a repeating task. The next due date moves forward from the later of (old due date, today), so
     * completing a task late does not create another overdue task. With `rotate`, it goes to the next member in household order
     * (a chore wheel), wrapping around at the end.
     */
    private Task spawnNext(Task done, LocalDate today, LocalDateTime now) {
        LocalDate base = done.getDueDate().isBefore(today) ? today : done.getDueDate();
        HouseholdMember assignee = done.isRotate() ? nextMember(done.getAssignee()) : done.getAssignee();
        Task n = new Task();
        n.setTitle(done.getTitle());
        n.setDescription(done.getDescription());
        n.setCategory(done.getCategory());
        n.setAssignee(assignee);
        n.setCreatedBy(done.getCreatedBy());
        n.setDueDate(base.plusDays(done.getRecurrence().getDays()));
        n.setPriority(done.getPriority());
        n.setRecurrence(done.getRecurrence());
        n.setRotate(done.isRotate());
        n.setStatus(Status.OPEN);
        tasks.saveAndFlush(n);
        done.setNextTaskId(n.getId());
        activity.save(new TaskActivity(n, "RECURRED", "Repeats " + done.getRecurrence().name().toLowerCase() + (done.isRotate() ? ", rotating to " + assignee.getName() : ""), "CareCircle", now));
        return n;
    }

    private HouseholdMember nextMember(HouseholdMember current) {
        List<HouseholdMember> all = members.findAllByOrderByIdAsc();
        for (int i = 0; i < all.size(); i++) {
            if (all.get(i).getId().equals(current.getId())) return all.get((i + 1) % all.size());
        }
        return current;
    }

    private void requireManage(HouseholdMember caller, Task t, String verb) {
        if (!caller.isAdult() && !t.getAssignee().getId().equals(caller.getId())) throw new ForbiddenException("Only the assignee or an adult can " + verb + " this task");
    }

    private HouseholdMember member(Long id) { return members.findById(id).orElseThrow(() -> new UnauthorizedException("Member no longer exists")); }

    private Task find(Long id) { return tasks.findById(id).orElseThrow(() -> new NotFoundException("Task " + id + " not found")); }
}
