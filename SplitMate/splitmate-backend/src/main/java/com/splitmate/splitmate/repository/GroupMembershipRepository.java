package com.splitmate.splitmate.repository;

import com.splitmate.splitmate.entity.GroupMembership;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GroupMembershipRepository extends JpaRepository<GroupMembership, Long> {

    // The groups a person is in
    List<GroupMembership> findByMemberId(Long memberId);

    // The people in a group
    List<GroupMembership> findByGroupId(Long groupId);

    boolean existsByGroupIdAndMemberId(Long groupId, Long memberId);

    long countByGroupId(Long groupId);
}
