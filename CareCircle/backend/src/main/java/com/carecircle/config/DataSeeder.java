package com.carecircle.config;

import com.carecircle.entity.*;
import com.carecircle.repository.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Seeds a lived-in household on an empty database: four members (every PIN is 1234), open chores and routines due around today
 * (two of them overdue), and a week of completed tasks so the leaderboard, points and streaks already have a story.
 * Everything is relative to today.
 */
@Component
public class DataSeeder implements CommandLineRunner {
    private final HouseholdMemberRepository members;
    private final TaskRepository tasks;
    private final TaskActivityRepository activity;
    private final PasswordEncoder encoder;

    public DataSeeder(HouseholdMemberRepository members, TaskRepository tasks, TaskActivityRepository activity, PasswordEncoder encoder) {
        this.members = members;
        this.tasks = tasks;
        this.activity = activity;
        this.encoder = encoder;
    }

    private List<HouseholdMember> m; // 0 Meera, 1 Rahul, 2 Aarav, 3 Tara

    @Override
    @Transactional
    public void run(String... args) {
        if (members.count() > 0) return;
        String pin = encoder.encode("1234");
        m = members.saveAll(List.of(
                new HouseholdMember("Meera Kulkarni", "Mum", true, "👩", "#FF8A65", pin),
                new HouseholdMember("Rahul Kulkarni", "Dad", true, "🧔", "#4DB6AC", pin),
                new HouseholdMember("Aarav", "Teen", false, "🎧", "#7986CB", pin),
                new HouseholdMember("Tara", "Kid", false, "🦄", "#F06292", pin)));

        //        title, description, category, assignee, creator, due (days from today), priority, repeat, rotate
        open("Take out the trash", "Kitchen bin and the bathroom bin, then down to the big bin.", "Cleaning", 2, 0, 0, Priority.LOW, Recurrence.DAILY, false);
        open("Water the balcony plants", "Two cups for the tulsi, a splash for the rest.", "Plants", 3, 0, 0, Priority.LOW, Recurrence.DAILY, true);
        open("Feed Bruno", "One scoop in the morning and one at night.", "Pets", 3, 1, 0, Priority.MEDIUM, Recurrence.DAILY, false);
        open("Set the dinner table", null, "Kitchen", 2, 0, 0, Priority.LOW, Recurrence.DAILY, true);
        open("Fix the wobbly dining chair", "Tighten the screws under the seat.", "Other", 1, 1, 0, Priority.MEDIUM, Recurrence.NONE, false);
        open("Pay the electricity bill", "Due this week. Use the app, the amount is on the fridge note.", "Bills", 1, 0, -1, Priority.HIGH, Recurrence.NONE, false);
        open("Return the library books", "Three books in the blue bag by the door.", "School", 2, 0, -2, Priority.MEDIUM, Recurrence.NONE, false);
        open("Weekly grocery run", "Check the list on the fridge first.", "Shopping", 1, 0, 1, Priority.MEDIUM, Recurrence.WEEKLY, false);
        open("Laundry day: sort and fold", null, "Laundry", 0, 0, 1, Priority.MEDIUM, Recurrence.WEEKLY, false);
        open("Science project poster", "Needs the solar system drawing and the labels.", "School", 3, 1, 2, Priority.HIGH, Recurrence.NONE, false);
        open("Book the dentist appointments", "Both kids, before the holidays.", "Events", 0, 1, 3, Priority.MEDIUM, Recurrence.NONE, false);
        open("Declutter the toy shelf", "Keep, donate or bin.", "Cleaning", 3, 0, 3, Priority.LOW, Recurrence.NONE, false);
        open("Clean the fish tank", null, "Pets", 2, 1, 4, Priority.MEDIUM, Recurrence.WEEKLY, false);
        open("Plan the Diwali party menu", "Eight guests. Two vegetarian starters.", "Events", 0, 0, 6, Priority.LOW, Recurrence.NONE, false);

        //          title, category, assignee, creator, completed (days ago), due offset vs completion day (0 = on time, -1 = it was due a day earlier, i.e. late), priority
        done("Cook dinner", "Kitchen", 0, 0, 0, 0, Priority.HIGH);
        done("Make the beds", "Cleaning", 2, 0, 0, 0, Priority.LOW);
        done("Wipe the kitchen counters", "Kitchen", 0, 0, 1, -1, Priority.LOW);
        done("Take out the recycling", "Cleaning", 2, 0, 1, 0, Priority.LOW);
        done("Wash the car", "Other", 1, 1, 1, 0, Priority.MEDIUM);
        done("Feed Bruno", "Pets", 3, 1, 1, 0, Priority.LOW);
        done("Order the gas cylinder", "Bills", 0, 1, 2, 0, Priority.MEDIUM);
        done("Walk Bruno", "Pets", 2, 1, 2, 0, Priority.MEDIUM);
        done("Tidy the playroom", "Cleaning", 3, 0, 2, 0, Priority.LOW);
        done("Water the plants", "Plants", 0, 0, 3, 0, Priority.LOW);
        done("Clean my room", "Cleaning", 2, 0, 3, -1, Priority.MEDIUM);
        done("Vacuum the living room", "Cleaning", 0, 0, 4, 0, Priority.MEDIUM);
        done("Iron the school uniforms", "Laundry", 0, 0, 5, 0, Priority.LOW);
    }

    private void open(String title, String desc, String cat, int assignee, int creator, int dueOffset, Priority p, Recurrence rec, boolean rotate) {
        LocalDateTime created = LocalDateTime.now().minusDays(Math.max(1, -dueOffset + 2));
        Task t = base(title, desc, cat, assignee, creator, LocalDate.now().plusDays(dueOffset), p, created);
        t.setRecurrence(rec);
        t.setRotate(rotate);
        tasks.save(t);
        log(t, "CREATED", "Assigned to " + m.get(assignee).getName(), m.get(creator).getName(), created);
        if (rec != Recurrence.NONE) log(t, "RECURRED", "Repeats " + rec.name().toLowerCase() + (rotate ? ", rotating between members" : ""), "CareCircle", created.plusMinutes(1));
    }

    private void done(String title, String cat, int assignee, int creator, int daysAgo, int dueShift, Priority p) {
        LocalDateTime at = LocalDate.now().minusDays(daysAgo).atTime(daysAgo == 0 ? 8 : 18, 15);
        if (daysAgo == 0) at = LocalDateTime.now().minusHours(1); // "today" completions must not be in the future
        LocalDate due = at.toLocalDate().plusDays(dueShift);
        Task t = base(title, null, cat, assignee, creator, due, p, at.minusDays(2));
        boolean onTime = !at.toLocalDate().isAfter(due);
        t.setStatus(Status.COMPLETED);
        t.setCompletedAt(at);
        t.setCompletedBy(m.get(assignee));
        t.setPoints(p.getPoints() + (onTime ? 5 : 0));
        tasks.save(t);
        log(t, "CREATED", "Assigned to " + m.get(assignee).getName(), m.get(creator).getName(), t.getCreatedAt());
        log(t, "COMPLETED", "+" + t.getPoints() + " points" + (onTime ? " (on time)" : " (late)"), m.get(assignee).getName(), at);
    }

    private Task base(String title, String desc, String cat, int assignee, int creator, LocalDate due, Priority p, LocalDateTime created) {
        Task t = new Task();
        t.setTitle(title);
        t.setDescription(desc);
        t.setCategory(cat);
        t.setAssignee(m.get(assignee));
        t.setCreatedBy(m.get(creator));
        t.setDueDate(due);
        t.setPriority(p);
        t.setCreatedAt(created);
        return t;
    }

    private void log(Task t, String action, String note, String actor, LocalDateTime at) {
        activity.save(new TaskActivity(t, action, note, actor, at));
    }
}
