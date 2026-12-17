package com.splitmate.splitmate.repository;

import com.splitmate.splitmate.entity.Member;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

// Database access for people
public interface MemberRepository extends JpaRepository<Member, Long> {

    // For login. Empty if nobody has this email.
    Optional<Member> findByEmailIgnoreCase(String email);

    // For sign-up: is this email taken?
    boolean existsByEmailIgnoreCase(String email);
}
