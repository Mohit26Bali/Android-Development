package com.splitmate.splitmate.service;

import com.splitmate.splitmate.dto.GroupResponse;
import com.splitmate.splitmate.dto.MemberResponse;
import com.splitmate.splitmate.entity.ExpenseGroup;
import com.splitmate.splitmate.entity.GroupMembership;
import com.splitmate.splitmate.entity.Member;
import com.splitmate.splitmate.repository.ExpenseGroupRepository;
import com.splitmate.splitmate.repository.GroupMembershipRepository;
import com.splitmate.splitmate.repository.MemberRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.util.List;

// Creating groups, joining them with a code, and listing a person's groups
@Service
public class GroupService {

    // No 0, O, 1 or I, which are easy to mix up when typing a code
    private static final String LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 6;

    private final ExpenseGroupRepository groupRepository;
    private final GroupMembershipRepository membershipRepository;
    private final MemberService memberService;
    private final MemberRepository memberRepository;
    private final SecureRandom random = new SecureRandom();

    public GroupService(ExpenseGroupRepository groupRepository,
                        GroupMembershipRepository membershipRepository,
                        MemberService memberService,
                        MemberRepository memberRepository) {
        this.groupRepository = groupRepository;
        this.membershipRepository = membershipRepository;
        this.memberService = memberService;
        this.memberRepository = memberRepository;
    }

    // The creator becomes the first member
    @Transactional
    public GroupResponse create(String name, Long memberId) {
        ExpenseGroup group = groupRepository.save(
                new ExpenseGroup(name.trim(), newCode(), memberId));
        membershipRepository.save(new GroupMembership(group.getId(), memberId));
        return toResponse(group);
    }

    @Transactional
    public GroupResponse join(String code, Long memberId) {
        ExpenseGroup group = groupRepository
                .findByJoinCode(code.trim().toUpperCase())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "No group has that code"));

        if (membershipRepository.existsByGroupIdAndMemberId(group.getId(), memberId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "You are already in this group");
        }
        membershipRepository.save(new GroupMembership(group.getId(), memberId));
        return toResponse(group);
    }

    // A member adds someone who already has an account, by their email.
    // The caller has already been checked to be in the group.
    @Transactional
    public MemberResponse addMember(Long groupId, String email) {
        Member person = memberRepository.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "No account has that email"));

        if (membershipRepository.existsByGroupIdAndMemberId(groupId, person.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    person.getName() + " is already in this group");
        }
        membershipRepository.save(new GroupMembership(groupId, person.getId()));
        return MemberResponse.from(person);
    }

    // Only the groups this person belongs to
    public List<GroupResponse> mine(Long memberId) {
        return membershipRepository.findByMemberId(memberId)
                .stream()
                .map(membership -> groupRepository.findById(membership.getGroupId()))
                .flatMap(java.util.Optional::stream)
                .map(this::toResponse)
                .toList();
    }

    public GroupResponse get(Long groupId) {
        return toResponse(memberService.getGroup(groupId));
    }

    // Gives a group that has no code yet one (groups from before codes existed)
    public void ensureCode(ExpenseGroup group) {
        if (group.getJoinCode() == null) {
            group.setJoinCode(newCode());
            groupRepository.save(group);
        }
    }

    private String newCode() {
        String code;
        do {
            StringBuilder text = new StringBuilder();
            for (int i = 0; i < CODE_LENGTH; i++) {
                text.append(LETTERS.charAt(random.nextInt(LETTERS.length())));
            }
            code = text.toString();
        } while (groupRepository.existsByJoinCode(code)); // must be unique
        return code;
    }

    private GroupResponse toResponse(ExpenseGroup group) {
        return new GroupResponse(
                group.getId(),
                group.getName(),
                group.getJoinCode(),
                membershipRepository.countByGroupId(group.getId()));
    }
}
