package com.splitmate.splitmate.service;

import com.splitmate.splitmate.dto.MemberResponse;
import com.splitmate.splitmate.entity.ExpenseGroup;
import com.splitmate.splitmate.entity.GroupMembership;
import com.splitmate.splitmate.entity.Member;
import com.splitmate.splitmate.repository.ExpenseGroupRepository;
import com.splitmate.splitmate.repository.GroupMembershipRepository;
import com.splitmate.splitmate.repository.MemberRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.List;

@Service
public class MemberService {

    private final ExpenseGroupRepository groupRepository;
    private final MemberRepository memberRepository;
    private final GroupMembershipRepository membershipRepository;

    public MemberService(ExpenseGroupRepository groupRepository,
                         MemberRepository memberRepository,
                         GroupMembershipRepository membershipRepository) {
        this.groupRepository = groupRepository;
        this.memberRepository = memberRepository;
        this.membershipRepository = membershipRepository;
    }

    // Finds a group, or answers 404 if there is no group with this id
    public ExpenseGroup getGroup(Long groupId) {
        return groupRepository.findById(groupId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Group not found"));
    }

    // A logged-in member may only reach the groups they belong to
    public void requireMember(Long groupId, Long memberId) {
        getGroup(groupId);

        if (!membershipRepository.existsByGroupIdAndMemberId(groupId, memberId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You are not a member of this group");
        }
    }

    // The people in a group, in the order they joined
    public List<Member> membersOf(Long groupId) {
        List<Long> ids = membershipRepository.findByGroupId(groupId)
                .stream()
                .map(GroupMembership::getMemberId)
                .toList();

        return memberRepository.findAllById(ids)
                .stream()
                .sorted(Comparator.comparing(Member::getId))
                .toList();
    }

    public List<MemberResponse> getMembers(Long groupId) {
        getGroup(groupId); // stops here if the group does not exist

        return membersOf(groupId)
                .stream()
                .map(MemberResponse::from)
                .toList();
    }
}
