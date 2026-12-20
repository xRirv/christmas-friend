package com.apnbf5.christmasfriend.group;

import com.apnbf5.christmasfriend.common.ConflictException;
import com.apnbf5.christmasfriend.common.ForbiddenException;
import com.apnbf5.christmasfriend.common.InvalidRequestException;
import com.apnbf5.christmasfriend.common.NotFoundException;
import com.apnbf5.christmasfriend.draw.AssignmentRepository;
import com.apnbf5.christmasfriend.group.dto.CreateGroupRequest;
import com.apnbf5.christmasfriend.group.dto.GroupDto;
import com.apnbf5.christmasfriend.group.dto.GroupSummaryDto;
import com.apnbf5.christmasfriend.group.dto.JoinGroupRequest;
import com.apnbf5.christmasfriend.group.dto.MemberDto;
import com.apnbf5.christmasfriend.group.events.AssignmentChanged;
import com.apnbf5.christmasfriend.group.events.GroupChanged;
import java.time.Clock;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GroupService {

    private static final int JOIN_CODE_ATTEMPTS = 10;

    private final ExchangeGroupRepository groups;
    private final MemberRepository members;
    private final AssignmentRepository assignments;
    private final GroupSnapshotReader snapshots;
    private final JoinCodeGenerator joinCodes;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    public GroupService(ExchangeGroupRepository groups, MemberRepository members, AssignmentRepository assignments,
                        GroupSnapshotReader snapshots, JoinCodeGenerator joinCodes,
                        ApplicationEventPublisher events, Clock clock) {
        this.groups = groups;
        this.members = members;
        this.assignments = assignments;
        this.snapshots = snapshots;
        this.joinCodes = joinCodes;
        this.events = events;
        this.clock = clock;
    }

    @Transactional
    public GroupDto create(CreateGroupRequest request, String sub) {
        if (request.exchangeDate().isBefore(LocalDate.now(clock))) {
            throw new InvalidRequestException("exchangeDate", "must be today or later");
        }
        ExchangeGroup group = groups.save(new ExchangeGroup(request.name(), unusedJoinCode(), request.budgetInr(),
                request.exchangeDate(), sub, clock.instant()));
        Member creator = new Member(group.getId(), sub, request.displayName(), clock.instant());
        creator.setOrganiser(true);
        members.save(creator);
        return view(group, sub);
    }

    @Transactional(readOnly = true)
    public Page<GroupSummaryDto> listMine(String sub, Pageable page) {
        // The order is fixed in the query, so a sort sent by the client is ignored.
        return groups.findSummariesForUser(sub, PageRequest.of(page.getPageNumber(), page.getPageSize()));
    }

    public GroupDto get(UUID groupId, String sub) {
        GroupSnapshot snapshot = snapshots.read(groupId);
        if (!snapshot.hasMember(sub)) {
            throw groupNotFound();
        }
        return GroupDto.forViewer(snapshot, sub);
    }

    @Transactional
    public GroupDto join(JoinGroupRequest request, String sub) {
        ExchangeGroup group = groups.findByJoinCodeForUpdate(request.joinCode())
                .orElseThrow(() -> new NotFoundException("No group uses that join code."));
        if (members.existsByGroupIdAndUserSub(group.getId(), sub)) {
            throw new ConflictException("You are already in this group.");
        }
        if (group.getStatus() != GroupStatus.OPEN) {
            throw new ConflictException("This group is no longer open for new members.");
        }
        members.save(new Member(group.getId(), sub, request.displayName(), clock.instant()));
        events.publishEvent(new GroupChanged(group.getId()));
        return view(group, sub);
    }

    @Transactional(readOnly = true)
    public MemberDto me(UUID groupId, String sub) {
        return toDto(membership(groupId, sub));
    }

    @Transactional
    public MemberDto updateWishlist(UUID groupId, String wishlist, String sub) {
        Member me = membership(groupId, sub);
        me.updateWishlist(wishlist);
        assignments.findGiverSub(me.getId())
                .ifPresent(giverSub -> events.publishEvent(new AssignmentChanged(groupId, giverSub)));
        return toDto(me);
    }

    @Transactional
    public void removeMember(UUID groupId, UUID memberId, String sub) {
        ExchangeGroup group = lock(groupId);
        requireOrganiser(group, sub);
        if (group.getStatus() != GroupStatus.OPEN) {
            throw new ConflictException("Members can only be removed while the group is open.");
        }
        Member member = memberOf(groupId, memberId);
        if (member.isOrganiser()) {
            throw new ConflictException("Organisers cannot be removed from the group.");
        }
        members.delete(member);
        events.publishEvent(new GroupChanged(groupId));
    }

    @Transactional
    public void makeOrganiser(UUID groupId, UUID memberId, String sub) {
        requireOrganiser(lock(groupId), sub);
        memberOf(groupId, memberId).setOrganiser(true);
        events.publishEvent(new GroupChanged(groupId));
    }

    /** The caller keeps their own role, so a group is never left without an organiser. */
    @Transactional
    public void removeOrganiser(UUID groupId, UUID memberId, String sub) {
        ExchangeGroup group = lock(groupId);
        requireOrganiser(group, sub);
        Member member = memberOf(groupId, memberId);
        if (member.getUserSub().equals(sub)) {
            throw new ConflictException("You cannot remove your own organiser role.");
        }
        if (group.wasCreatedBy(member.getUserSub())) {
            throw new ConflictException("The person who created the group stays an organiser.");
        }
        member.setOrganiser(false);
        events.publishEvent(new GroupChanged(groupId));
    }

    /** Leaving is closed once the draw starts: it would break the loop and leave someone without a gift. */
    @Transactional
    public void leave(UUID groupId, String sub) {
        ExchangeGroup group = lock(groupId);
        Member me = membership(groupId, sub);
        if (group.getStatus() != GroupStatus.OPEN) {
            throw new ConflictException("You cannot leave after the draw has started.");
        }
        boolean lastPerson = members.countByGroupId(groupId) == 1;
        if (!lastPerson && me.isOrganiser()
                && !members.existsByGroupIdAndOrganiserTrueAndIdNot(groupId, me.getId())) {
            throw new ConflictException("Make someone else an organiser before you leave.");
        }
        members.delete(me);
        if (lastPerson) {
            groups.delete(group);
        }
        events.publishEvent(new GroupChanged(groupId));
    }

    /** Non-members get 404 so the group's existence does not leak; members who are not organisers get 403. */
    public void requireOrganiser(ExchangeGroup group, String sub) {
        if (!membership(group.getId(), sub).isOrganiser()) {
            throw new ForbiddenException("Only an organiser can do this.");
        }
    }

    private ExchangeGroup lock(UUID groupId) {
        return groups.findByIdForUpdate(groupId).orElseThrow(GroupService::groupNotFound);
    }

    private Member memberOf(UUID groupId, UUID memberId) {
        return members.findByIdAndGroupId(memberId, groupId)
                .orElseThrow(() -> new NotFoundException("Member not found."));
    }

    private Member membership(UUID groupId, String sub) {
        return members.findByGroupIdAndUserSub(groupId, sub).orElseThrow(GroupService::groupNotFound);
    }

    private GroupDto view(ExchangeGroup group, String sub) {
        return GroupDto.forViewer(
                GroupSnapshot.of(group, members.findByGroupIdOrderByJoinedAtAscIdAsc(group.getId())), sub);
    }

    private String unusedJoinCode() {
        for (int i = 0; i < JOIN_CODE_ATTEMPTS; i++) {
            String code = joinCodes.next();
            if (!groups.existsByJoinCode(code)) {
                return code;
            }
        }
        throw new IllegalStateException("Could not find an unused join code");
    }

    private static MemberDto toDto(Member m) {
        return new MemberDto(m.getId(), m.getDisplayName(), m.getWishlist());
    }

    public static NotFoundException groupNotFound() {
        return new NotFoundException("Group not found.");
    }
}
