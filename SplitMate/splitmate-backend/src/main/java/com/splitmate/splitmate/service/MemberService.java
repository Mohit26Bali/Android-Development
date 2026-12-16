package com.splitmate.splitmate.service;

import com.splitmate.splitmate.dto.MemberResponse;
import com.splitmate.splitmate.entity.ExpenseGroup;
import com.splitmate.splitmate.repository.ExpenseGroupRepository;
import com.splitmate.splitmate.repository.MemberRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class MemberService {

    private final ExpenseGroupRepository groupRepository;
    private final MemberRepository memberRepository;

    public MemberService(ExpenseGroupRepository groupRepository,
                         MemberRepository memberRepository) {
        this.groupRepository = groupRepository;
        this.memberRepository = memberRepository;
    }

    // Finds a group, or answers 404 if there is no group with this id
    public ExpenseGroup getGroup(Long groupId) {
        return groupRepository.findById(groupId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Group not found"));
    }

    // A logged-in member may only reach their own group
    public void requireMember(Long groupId, Long memberId) {
        getGroup(groupId);
        boolean belongs = memberRepository.findById(memberId)
                .map(member -> member.getGroupId().equals(groupId))
                .orElse(false);

        if (!belongs) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You are not a member of this group");
        }
    }

    public List<MemberResponse> getMembers(Long groupId) {
        getGroup(groupId); // stops here if the group does not exist

        return memberRepository.findByGroupId(groupId)
                .stream()
                .map(MemberResponse::from)
                .toList();
    }
}
