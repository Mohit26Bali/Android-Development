package com.splitmate.splitmate.config;

import com.splitmate.splitmate.entity.ExpenseGroup;
import com.splitmate.splitmate.entity.GroupMembership;
import com.splitmate.splitmate.entity.Member;
import com.splitmate.splitmate.entity.Category;
import com.splitmate.splitmate.repository.ExpenseGroupRepository;
import com.splitmate.splitmate.repository.ExpenseRepository;
import com.splitmate.splitmate.service.CategoryGuesser;
import com.splitmate.splitmate.repository.GroupMembershipRepository;
import com.splitmate.splitmate.repository.MemberRepository;
import com.splitmate.splitmate.service.GroupService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

// On start-up: moves old data to the new tables, or creates the demo group
@Component
public class DataSeeder implements CommandLineRunner {

    // Demo password for the seeded people. It follows the strong-password rule.
    private static final String DEMO_PASSWORD = "Password@123";

    private final ExpenseGroupRepository groupRepository;
    private final MemberRepository memberRepository;
    private final GroupMembershipRepository membershipRepository;
    private final PasswordEncoder passwordEncoder;
    private final GroupService groupService;
    private final JdbcTemplate jdbc;
    private final ExpenseRepository expenseRepository;

    // Spring passes everything in (constructor injection)
    public DataSeeder(ExpenseGroupRepository groupRepository,
                      MemberRepository memberRepository,
                      GroupMembershipRepository membershipRepository,
                      PasswordEncoder passwordEncoder,
                      GroupService groupService,
                      JdbcTemplate jdbc,
                      ExpenseRepository expenseRepository) {
        this.groupRepository = groupRepository;
        this.memberRepository = memberRepository;
        this.membershipRepository = membershipRepository;
        this.passwordEncoder = passwordEncoder;
        this.groupService = groupService;
        this.jdbc = jdbc;
        this.expenseRepository = expenseRepository;
    }

    @Override
    public void run(String... args) {
        migrateOldMembers();

        if (memberRepository.count() == 0 && groupRepository.count() == 0) {
            createDemoGroup();
        }

        // groups made before join codes existed get one
        groupRepository.findAll().forEach(groupService::ensureCode);

        categoriseOldExpenses();
    }

    // Earlier versions kept people in "group_member", with one group each.
    // Copy them across, keeping their ids so existing expenses still match.
    private void migrateOldMembers() {
        if (memberRepository.count() > 0) {
            return;
        }
        Integer old;
        try {
            old = jdbc.queryForObject("select count(*) from group_member", Integer.class);
        } catch (DataAccessException noOldTable) {
            return; // a new database
        }
        if (old == null || old == 0) {
            return;
        }
        jdbc.update("insert into app_user (id, name, email, password_hash) "
                + "select id, name, email, password_hash from group_member");
        jdbc.update("insert into group_membership (group_id, member_id) "
                + "select group_id, id from group_member");
    }

    // Expenses saved before categories existed have none. Guess one from the
    // description, once; after this, every expense has a category.
    private void categoriseOldExpenses() {
        expenseRepository.findAll().stream()
                .filter(expense -> !expense.hasCategory())
                .forEach(expense -> {
                    expense.setCategory(expense.isSettlement()
                            ? Category.OTHER
                            : CategoryGuesser.guess(expense.getDescription()));
                    expenseRepository.save(expense);
                });
    }

    private void createDemoGroup() {
        String hash = passwordEncoder.encode(DEMO_PASSWORD);

        List<Member> people = memberRepository.saveAll(List.of(
                new Member("Mohit Bali", "mohit.bali@example.com", hash),
                new Member("Rahul Bhat", "rahul.bhat@example.com", hash),
                new Member("Abhinandan Rai", "abhinandan.rai@example.com", hash),
                new Member("Anurag Bharadwaj", "anurag.bharadwaj@example.com", hash)));

        ExpenseGroup group = groupRepository.save(
                new ExpenseGroup("Flat 12", null, people.get(0).getId()));
        for (Member person : people) {
            membershipRepository.save(new GroupMembership(group.getId(), person.getId()));
        }
    }
}
