package com.splitmate.splitmate.config;

import com.splitmate.splitmate.entity.ExpenseGroup;
import com.splitmate.splitmate.entity.Member;
import com.splitmate.splitmate.repository.ExpenseGroupRepository;
import com.splitmate.splitmate.repository.MemberRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

// Creates the first group and its members, and gives members a password
@Component
public class DataSeeder implements CommandLineRunner {

    private final ExpenseGroupRepository groupRepository;
    private final MemberRepository memberRepository;
    private final PasswordEncoder passwordEncoder;

    // Demo password for every seeded member
    private static final String DEMO_PASSWORD = "Password@123";

    // Spring passes the repositories in (constructor injection)
    public DataSeeder(ExpenseGroupRepository groupRepository,
                      MemberRepository memberRepository,
                      PasswordEncoder passwordEncoder) {
        this.groupRepository = groupRepository;
        this.memberRepository = memberRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (groupRepository.count() == 0) {
            createGroupAndMembers();
        }
        addMissingPasswords();
    }

    private void createGroupAndMembers() {

        ExpenseGroup group = groupRepository.save(new ExpenseGroup("Flat 12"));
        Long groupId = group.getId();

        memberRepository.saveAll(List.of(
                new Member("Mohit Bali", "mohit.bali@gmail.com", groupId),
                new Member("Rahul Bhat", "rahul.bhat@gmail.com", groupId),
                new Member("Abhinandan Rai", "abhinandan.rai@gmail.com", groupId),
                new Member("Anurag Bharadwaj", "anurag.bharadwaj@example.com", groupId)
        ));
    }

    // Also covers members saved before passwords existed
    private void addMissingPasswords() {
        for (Member member : memberRepository.findAll()) {
            if (member.getPasswordHash() == null) {
                member.setPasswordHash(passwordEncoder.encode(DEMO_PASSWORD));
                memberRepository.save(member);
            }
        }
    }
}
