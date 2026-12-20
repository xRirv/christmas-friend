package com.apnbf5.christmasfriend.group;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.apnbf5.christmasfriend.common.ConflictException;
import com.apnbf5.christmasfriend.common.ForbiddenException;
import com.apnbf5.christmasfriend.common.InvalidRequestException;
import com.apnbf5.christmasfriend.common.NotFoundException;
import com.apnbf5.christmasfriend.draw.AssignmentRepository;
import com.apnbf5.christmasfriend.group.dto.CreateGroupRequest;
import com.apnbf5.christmasfriend.group.dto.GroupDto;
import com.apnbf5.christmasfriend.group.dto.JoinGroupRequest;
import com.apnbf5.christmasfriend.group.events.AssignmentChanged;
import com.apnbf5.christmasfriend.group.events.GroupChanged;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class GroupServiceTest {

    /** 00:30 on 20 December in India, still the 19th in UTC. */
    private static final Instant NOW = Instant.parse("2026-12-19T19:00:00Z");
    private static final LocalDate TODAY_IST = LocalDate.of(2026, 12, 20);
    private static final UUID ID = UUID.randomUUID();

    @Mock ExchangeGroupRepository groups;
    @Mock MemberRepository members;
    @Mock AssignmentRepository assignments;
    @Mock GroupSnapshotReader snapshots;
    @Mock JoinCodeGenerator joinCodes;
    @Mock ApplicationEventPublisher events;

    private GroupService service;
    private ExchangeGroup group;

    @BeforeEach
    void setUp() {
        service = new GroupService(groups, members, assignments, snapshots, joinCodes, events,
                Clock.fixed(NOW, ZoneId.of("Asia/Kolkata")));
        group = new ExchangeGroup("Hostel B", "ABC234", 500, TODAY_IST, "owner", NOW);
        ReflectionTestUtils.setField(group, "id", ID);
    }

    private static Member member(String sub) {
        Member m = new Member(ID, sub, "Name " + sub, NOW);
        ReflectionTestUtils.setField(m, "id", UUID.randomUUID());
        m.setOrganiser(sub.equals("owner"));
        return m;
    }

    @Test
    void create_valid_savesGroupAndAddsOrganiserAsMember() {
        when(joinCodes.next()).thenReturn("TAKEN2", "ABC234");
        when(groups.existsByJoinCode("TAKEN2")).thenReturn(true);
        when(groups.existsByJoinCode("ABC234")).thenReturn(false);
        when(groups.save(any())).thenReturn(group);
        when(members.findByGroupIdOrderByJoinedAtAscIdAsc(ID)).thenReturn(List.of(member("owner")));

        GroupDto dto = service.create(new CreateGroupRequest("Hostel B", 500, TODAY_IST, "Asha"), "owner");

        verify(members).save(any(Member.class));
        assertThat(dto.joinCode()).isEqualTo("ABC234");
        assertThat(dto.isOwner()).isTrue();
        assertThat(dto.memberCount()).isEqualTo(1);
    }

    @Test
    void create_yesterdayInIndia_isRejected() {
        var request = new CreateGroupRequest("Hostel B", 500, TODAY_IST.minusDays(1), "Asha");
        assertThatThrownBy(() -> service.create(request, "owner")).isInstanceOf(InvalidRequestException.class);
        verifyNoInteractions(groups, members);
    }

    @Test
    void get_member_doesNotSeeJoinCode() {
        when(snapshots.read(ID)).thenReturn(GroupSnapshot.of(group, List.of(member("owner"), member("user-2"))));
        assertThat(service.get(ID, "user-2").joinCode()).isNull();
        assertThat(service.get(ID, "owner").joinCode()).isEqualTo("ABC234");
    }

    @Test
    void get_nonMember_isNotFound() {
        when(snapshots.read(ID)).thenReturn(GroupSnapshot.of(group, List.of(member("owner"))));
        assertThatThrownBy(() -> service.get(ID, "stranger")).isInstanceOf(NotFoundException.class);
    }

    @Test
    void join_openGroup_addsMemberAndSignalsChange() {
        when(groups.findByJoinCodeForUpdate("ABC234")).thenReturn(Optional.of(group));
        service.join(new JoinGroupRequest(" abc234 ", "Ravi"), "user-2");
        verify(members).save(any(Member.class));
        verify(events).publishEvent(new GroupChanged(ID));
    }

    @Test
    void join_unknownCode_isNotFound() {
        when(groups.findByJoinCodeForUpdate("ZZZZZZ")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.join(new JoinGroupRequest("ZZZZZZ", "Ravi"), "user-2"))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void join_alreadyMember_conflicts() {
        when(groups.findByJoinCodeForUpdate("ABC234")).thenReturn(Optional.of(group));
        when(members.existsByGroupIdAndUserSub(ID, "user-2")).thenReturn(true);
        assertThatThrownBy(() -> service.join(new JoinGroupRequest("ABC234", "Ravi"), "user-2"))
                .isInstanceOf(ConflictException.class);
        verify(members, never()).save(any());
    }

    @Test
    void join_drawStarted_conflicts() {
        group.startDraw(NOW);
        when(groups.findByJoinCodeForUpdate("ABC234")).thenReturn(Optional.of(group));
        assertThatThrownBy(() -> service.join(new JoinGroupRequest("ABC234", "Ravi"), "user-2"))
                .isInstanceOf(ConflictException.class);
        verify(members, never()).save(any());
    }

    @Test
    void updateWishlist_afterDraw_signalsTheGiver() {
        Member me = member("user-2");
        when(members.findByGroupIdAndUserSub(ID, "user-2")).thenReturn(Optional.of(me));
        when(assignments.findGiverSub(me.getId())).thenReturn(Optional.of("user-3"));
        assertThat(service.updateWishlist(ID, "Books", "user-2").wishlist()).isEqualTo("Books");
        verify(events).publishEvent(new AssignmentChanged(ID, "user-3"));
    }

    @Test
    void updateWishlist_nonMember_isNotFound() {
        when(members.findByGroupIdAndUserSub(ID, "stranger")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.updateWishlist(ID, "x", "stranger")).isInstanceOf(NotFoundException.class);
    }

    @Test
    void removeMember_owner_deletesMember() {
        Member target = member("user-2");
        lockedGroupWith(member("owner"));
        when(members.findByIdAndGroupId(target.getId(), ID)).thenReturn(Optional.of(target));
        service.removeMember(ID, target.getId(), "owner");
        verify(members).delete(target);
        verify(events).publishEvent(new GroupChanged(ID));
    }

    @Test
    void removeMember_organiser_conflicts() {
        Member owner = member("owner");
        lockedGroupWith(owner);
        when(members.findByIdAndGroupId(owner.getId(), ID)).thenReturn(Optional.of(owner));
        assertThatThrownBy(() -> service.removeMember(ID, owner.getId(), "owner"))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void requireOrganiser_memberGetsForbidden_strangerGetsNotFound() {
        when(members.findByGroupIdAndUserSub(ID, "user-2")).thenReturn(Optional.of(member("user-2")));
        when(members.findByGroupIdAndUserSub(ID, "stranger")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.requireOrganiser(group, "user-2")).isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> service.requireOrganiser(group, "stranger")).isInstanceOf(NotFoundException.class);
    }

    /** The group is found under lock, and the given member is the caller. */
    private void lockedGroupWith(Member caller) {
        when(groups.findByIdForUpdate(ID)).thenReturn(Optional.of(group));
        when(members.findByGroupIdAndUserSub(ID, caller.getUserSub())).thenReturn(Optional.of(caller));
    }

    @Test
    void makeOrganiser_byOrganiser_promotesMember() {
        Member target = member("user-2");
        lockedGroupWith(member("owner"));
        when(members.findByIdAndGroupId(target.getId(), ID)).thenReturn(Optional.of(target));
        service.makeOrganiser(ID, target.getId(), "owner");
        assertThat(target.isOrganiser()).isTrue();
        verify(events).publishEvent(new GroupChanged(ID));
    }

    @Test
    void makeOrganiser_byPlainMember_isForbidden() {
        Member caller = member("user-2");
        lockedGroupWith(caller);
        assertThatThrownBy(() -> service.makeOrganiser(ID, caller.getId(), "user-2"))
                .isInstanceOf(ForbiddenException.class);
        assertThat(caller.isOrganiser()).isFalse();
    }

    @Test
    void removeOrganiser_promotedMember_losesRole() {
        Member target = member("user-2");
        target.setOrganiser(true);
        lockedGroupWith(member("owner"));
        when(members.findByIdAndGroupId(target.getId(), ID)).thenReturn(Optional.of(target));
        service.removeOrganiser(ID, target.getId(), "owner");
        assertThat(target.isOrganiser()).isFalse();
    }

    @Test
    void removeOrganiser_creatorOrSelf_conflicts() {
        Member creator = member("owner");
        Member promoted = member("user-2");
        promoted.setOrganiser(true);
        lockedGroupWith(promoted);
        when(members.findByIdAndGroupId(creator.getId(), ID)).thenReturn(Optional.of(creator));
        when(members.findByIdAndGroupId(promoted.getId(), ID)).thenReturn(Optional.of(promoted));
        assertThatThrownBy(() -> service.removeOrganiser(ID, creator.getId(), "user-2"))
                .isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service.removeOrganiser(ID, promoted.getId(), "user-2"))
                .isInstanceOf(ConflictException.class);
        assertThat(creator.isOrganiser()).isTrue();
        assertThat(promoted.isOrganiser()).isTrue();
    }

    @Test
    void leave_member_isDeletedAndGroupStays() {
        Member me = member("user-2");
        lockedGroupWith(me);
        when(members.countByGroupId(ID)).thenReturn(3L);
        service.leave(ID, "user-2");
        verify(members).delete(me);
        verify(groups, never()).delete(any());
        verify(events).publishEvent(new GroupChanged(ID));
    }

    @Test
    void leave_onlyOrganiser_mustPromoteSomeoneFirst() {
        Member me = member("owner");
        lockedGroupWith(me);
        when(members.countByGroupId(ID)).thenReturn(3L);
        assertThatThrownBy(() -> service.leave(ID, "owner")).isInstanceOf(ConflictException.class);
        verify(members, never()).delete(any());

        when(members.existsByGroupIdAndOrganiserTrueAndIdNot(ID, me.getId())).thenReturn(true);
        service.leave(ID, "owner");
        verify(members).delete(me);
    }

    @Test
    void leave_lastPerson_deletesGroup() {
        lockedGroupWith(member("owner"));
        when(members.countByGroupId(ID)).thenReturn(1L);
        service.leave(ID, "owner");
        verify(groups).delete(group);
    }

    @Test
    void leave_drawStarted_conflicts() {
        group.startDraw(NOW);
        lockedGroupWith(member("user-2"));
        assertThatThrownBy(() -> service.leave(ID, "user-2")).isInstanceOf(ConflictException.class);
        verify(members, never()).delete(any());
    }
}
