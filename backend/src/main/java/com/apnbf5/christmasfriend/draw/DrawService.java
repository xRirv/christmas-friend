package com.apnbf5.christmasfriend.draw;

import com.apnbf5.christmasfriend.common.ConflictException;
import com.apnbf5.christmasfriend.draw.dto.AssignmentDto;
import com.apnbf5.christmasfriend.draw.dto.DrawStatusDto;
import com.apnbf5.christmasfriend.group.ExchangeGroup;
import com.apnbf5.christmasfriend.group.ExchangeGroupRepository;
import com.apnbf5.christmasfriend.group.GroupService;
import com.apnbf5.christmasfriend.group.GroupStatus;
import com.apnbf5.christmasfriend.group.Member;
import com.apnbf5.christmasfriend.group.MemberRepository;
import com.apnbf5.christmasfriend.group.events.GroupChanged;
import com.apnbf5.christmasfriend.group.events.GroupEvent;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DrawService {

    static final int MIN_MEMBERS = 3;
    static final String TOO_MANY_EXCLUSIONS = "Too many exclusions";
    static final String TIMED_OUT = "The draw took too long. Please try again.";
    private static final Logger log = LoggerFactory.getLogger(DrawService.class);

    private final ExchangeGroupRepository groups;
    private final MemberRepository members;
    private final AssignmentRepository assignments;
    private final AssignmentReader assignmentReader;
    private final GroupService groupService;
    private final DrawAlgorithm algorithm;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    public DrawService(ExchangeGroupRepository groups, MemberRepository members, AssignmentRepository assignments,
                       AssignmentReader assignmentReader, GroupService groupService, DrawAlgorithm algorithm,
                       ApplicationEventPublisher events, Clock clock) {
        this.groups = groups;
        this.members = members;
        this.assignments = assignments;
        this.assignmentReader = assignmentReader;
        this.groupService = groupService;
        this.algorithm = algorithm;
        this.events = events;
        this.clock = clock;
    }

    /** Marks the group DRAWING and queues the work. The consumer does the actual draw. */
    @Transactional
    public DrawStatusDto requestDraw(UUID groupId, String sub) {
        ExchangeGroup group = groups.findByIdForUpdate(groupId).orElseThrow(GroupService::groupNotFound);
        groupService.requireOrganiser(group, sub);
        if (!group.canStartDraw()) {
            throw new ConflictException("The draw has already started or finished.");
        }
        if (members.countByGroupId(groupId) < MIN_MEMBERS) {
            throw new ConflictException("A draw needs at least " + MIN_MEMBERS + " members.");
        }
        group.startDraw(clock.instant());
        publish(GroupEvent.Type.DRAW_REQUESTED, group);
        return statusOf(group);
    }

    /** Safe to call twice: only a group that is still DRAWING is drawn. */
    @Transactional
    public void runDraw(UUID groupId) {
        Optional<ExchangeGroup> found = groups.findByIdForUpdate(groupId);
        if (found.isEmpty() || found.get().getStatus() != GroupStatus.DRAWING) {
            log.info("Nothing to draw for group {}", groupId);
            return;
        }
        ExchangeGroup group = found.get();
        List<UUID> memberIds = members.findByGroupIdOrderByJoinedAtAscIdAsc(groupId).stream()
                .map(Member::getId).toList();
        Optional<Map<UUID, UUID>> pairs = algorithm.draw(memberIds, (giver, receiver) -> false);
        if (pairs.isPresent()) {
            assignments.saveAll(pairs.get().entrySet().stream()
                    .map(p -> new Assignment(groupId, p.getKey(), p.getValue())).toList());
            group.completeDraw();
        } else {
            group.failDraw(TOO_MANY_EXCLUSIONS);
        }
        publish(GroupEvent.Type.DRAW_COMPLETED, group);
    }

    /** Frees a group whose event was lost (Kafka down, crash, dead letter) so the owner can retry. */
    @Transactional
    public void failIfStuck(UUID groupId, Instant cutoff) {
        groups.findByIdForUpdate(groupId)
                .filter(g -> g.getStatus() == GroupStatus.DRAWING && g.getDrawRequestedAt().isBefore(cutoff))
                .ifPresent(g -> {
                    log.warn("Draw for group {} timed out", groupId);
                    g.failDraw(TIMED_OUT);
                    publish(GroupEvent.Type.DRAW_COMPLETED, g);
                });
    }

    @Transactional(readOnly = true)
    public DrawStatusDto status(UUID groupId, String sub) {
        requireMember(groupId, sub);
        return statusOf(groups.findById(groupId).orElseThrow(GroupService::groupNotFound));
    }

    public AssignmentDto myAssignment(UUID groupId, String sub) {
        return assignmentReader.read(groupId, sub);
    }

    private void requireMember(UUID groupId, String sub) {
        if (!members.existsByGroupIdAndUserSub(groupId, sub)) {
            throw GroupService.groupNotFound();
        }
    }

    private void publish(GroupEvent.Type type, ExchangeGroup g) {
        events.publishEvent(new GroupChanged(g.getId()));
        events.publishEvent(GroupEvent.of(type, clock.instant(), g.getOwnerSub(),
                new GroupEvent.Payload(g.getId(), g.getStatus(), g.getFailureReason())));
    }

    private static DrawStatusDto statusOf(ExchangeGroup g) {
        return new DrawStatusDto(g.getStatus(), g.getFailureReason());
    }
}
