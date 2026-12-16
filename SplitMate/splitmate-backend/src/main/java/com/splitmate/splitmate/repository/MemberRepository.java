package com.splitmate.splitmate.repository;

import com.splitmate.splitmate.entity.Member;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MemberRepository extends JpaRepository<Member, Long> { // Spring Data JPA generates the implementation at runtime

    List<Member> findByGroupId(Long groupId);

    // For login. Empty if no member has this email.
    Optional<Member> findByEmailIgnoreCase(String email);
}
