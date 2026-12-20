package com.apnbf5.christmasfriend.draw;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.apnbf5.christmasfriend.common.ConflictException;
import com.apnbf5.christmasfriend.common.ForbiddenException;
import com.apnbf5.christmasfriend.common.NotFoundException;
import com.apnbf5.christmasfriend.group.ExchangeGroup;
import com.apnbf5.christmasfriend.group.ExchangeGroupRepository;
import com.apnbf5.christmasfriend.group.GroupService;
import com.apnbf5.christmasfriend.group.GroupStatus;
import com.apnbf5.christmasfriend.group.Member;
import com.apnbf5.christmasfriend.group.MemberRepository;
import com.apnbf5.christmasfriend.group.events.GroupEvent;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.IntStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class DrawServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-20T06:00:00Z");
    private static final UUID ID = UUID.randomUUID();

    @Mock ExchangeGroupRepository groups;
    @Mock MemberRepository members;
    @Mock AssignmentRepository assignments;
    @Mock AssignmentReader reader;
    @Mock GroupService groupService;
    @Mock ApplicationEventPublisher events;
    @Captor ArgumentCaptor<Object> published;
    @Captor ArgumentCaptor<List<Assignment>> saved;

    private DrawService service;
    private ExchangeGroup group;

    @BeforeEach
    void setUp() {
        service = serviceWith(new DrawAlgorithm());
        group = new ExchangeGroup("Hostel B", "ABC234", 500, LocalDate.of(2026, 12, 24), "owner", NOW);
        ReflectionTestUtils.setField(group, "id", ID);
    }

    private DrawService serviceWith(DrawAlgorithm algorithm) {
        return new DrawService(groups, members, assignments, reader, groupService, algorithm, events,
                Clock.fixed(NOW, ZoneOffset.UTC));
    }

    private void groupExists() {
        when(groups.findByIdForUpdate(ID)).thenReturn(Optional.of(group));
    }

    private void groupHasMembers(int count) {
        when(members.findByGroupIdOrderByJoinedAtAscIdAsc(ID)).thenReturn(IntStream.range(0, count).mapToObj(i -> {
            Member m = new Member(ID, "user-" + i, "User " + i, NOW);
            ReflectionTestUtils.setField(m, "id", UUID.randomUUID());
            return m;
        }).toList());
    }

    private GroupEvent publishedEvent() {
        verify(events, atLeastOnce()).publishEvent(published.capture());
        return published.getAllValues().stream().filter(GroupEvent.class::isInstance).map(GroupEvent.class::cast)
                .findFirst().orElseThrow();
    }

    @Test
    void requestDraw_ownerWithEnoughMembers_marksDrawingAndPublishes() {
        groupExists();
        when(members.countByGroupId(ID)).thenReturn(3L);

        assertThat(service.requestDraw(ID, "owner").status()).isEqualTo(GroupStatus.DRAWING);

        GroupEvent event = publishedEvent();
        assertThat(event.type()).isEqualTo(GroupEvent.Type.DRAW_REQUESTED);
        assertThat(event.payload().groupId()).isEqualTo(ID);
    }

    @Test
    void requestDraw_tooFewMembers_conflicts() {
        groupExists();
        when(members.countByGroupId(ID)).thenReturn(2L);
        assertThatThrownBy(() -> service.requestDraw(ID, "owner")).isInstanceOf(ConflictException.class);
        assertThat(group.getStatus()).isEqualTo(GroupStatus.OPEN);
        verifyNoInteractions(events);
    }

    @Test
    void requestDraw_alreadyDrawing_conflicts() {
        group.startDraw(NOW);
        groupExists();
        assertThatThrownBy(() -> service.requestDraw(ID, "owner")).isInstanceOf(ConflictException.class);
        verifyNoInteractions(events);
    }

    @Test
    void requestDraw_afterFailure_startsAgainAndClearsReason() {
        group.startDraw(NOW);
        group.failDraw("boom");
        groupExists();
        when(members.countByGroupId(ID)).thenReturn(3L);
        service.requestDraw(ID, "owner");
        assertThat(group.getStatus()).isEqualTo(GroupStatus.DRAWING);
        assertThat(group.getFailureReason()).isNull();
    }

    @Test
    void requestDraw_notOwner_isRejected() {
        groupExists();
        doThrow(new ForbiddenException("no")).when(groupService).requireOrganiser(group, "other");
        assertThatThrownBy(() -> service.requestDraw(ID, "other")).isInstanceOf(ForbiddenException.class);
        verifyNoInteractions(events);
    }

    @Test
    void runDraw_drawingGroup_savesOneAssignmentPerMember() {
        group.startDraw(NOW);
        groupExists();
        groupHasMembers(5);

        service.runDraw(ID);

        verify(assignments).saveAll(saved.capture());
        assertThat(saved.getValue()).hasSize(5)
                .allSatisfy(a -> assertThat(a.getGiverMemberId()).isNotEqualTo(a.getReceiverMemberId()));
        assertThat(saved.getValue()).extracting(Assignment::getReceiverMemberId).doesNotHaveDuplicates();
        assertThat(group.getStatus()).isEqualTo(GroupStatus.DRAWN);
        assertThat(publishedEvent().type()).isEqualTo(GroupEvent.Type.DRAW_COMPLETED);
    }

    @Test
    void runDraw_alreadyDrawn_doesNothing() {
        group.completeDraw();
        groupExists();
        service.runDraw(ID);
        verifyNoInteractions(assignments, events);
    }

    @Test
    void runDraw_noValidDraw_failsWithReason() {
        DrawAlgorithm impossible = mock(DrawAlgorithm.class);
        when(impossible.draw(anyList(), any())).thenReturn(Optional.empty());
        group.startDraw(NOW);
        groupExists();
        groupHasMembers(3);

        serviceWith(impossible).runDraw(ID);

        assertThat(group.getStatus()).isEqualTo(GroupStatus.FAILED);
        assertThat(group.getFailureReason()).isEqualTo("Too many exclusions");
        verify(assignments, never()).saveAll(any());
    }

    @Test
    void failIfStuck_oldDraw_fails() {
        group.startDraw(NOW.minusSeconds(300));
        groupExists();
        service.failIfStuck(ID, NOW.minusSeconds(120));
        assertThat(group.getStatus()).isEqualTo(GroupStatus.FAILED);
    }

    @Test
    void failIfStuck_recentDraw_isLeftAlone() {
        group.startDraw(NOW);
        groupExists();
        service.failIfStuck(ID, NOW.minusSeconds(120));
        assertThat(group.getStatus()).isEqualTo(GroupStatus.DRAWING);
        verifyNoInteractions(events);
    }

    @Test
    void status_nonMember_isNotFound() {
        when(members.existsByGroupIdAndUserSub(ID, "stranger")).thenReturn(false);
        assertThatThrownBy(() -> service.status(ID, "stranger")).isInstanceOf(NotFoundException.class);
    }
}
