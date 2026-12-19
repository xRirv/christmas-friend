package com.apnbf5.christmasfriend.draw;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.apnbf5.christmasfriend.group.GroupStatus;
import com.apnbf5.christmasfriend.group.events.GroupEvent;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class DrawEventConsumerTest {

    private static final UUID GROUP = UUID.randomUUID();

    @Mock DrawService drawService;
    @Mock IdempotencyGuard idempotency;
    @InjectMocks DrawEventConsumer consumer;

    private static GroupEvent event(GroupEvent.Type type) {
        return GroupEvent.of(type, Instant.EPOCH, "owner", new GroupEvent.Payload(GROUP, GroupStatus.DRAWING, null));
    }

    @Test
    void onEvent_newRequest_runsDraw() {
        GroupEvent event = event(GroupEvent.Type.DRAW_REQUESTED);
        when(idempotency.claim(event.eventId())).thenReturn(true);
        consumer.onEvent(event);
        verify(drawService).runDraw(GROUP);
    }

    @Test
    void onEvent_duplicateEventId_isSkipped() {
        GroupEvent event = event(GroupEvent.Type.DRAW_REQUESTED);
        when(idempotency.claim(event.eventId())).thenReturn(false);
        consumer.onEvent(event);
        verifyNoInteractions(drawService);
    }

    @Test
    void onEvent_drawFails_releasesClaimSoRetryCanRun() {
        GroupEvent event = event(GroupEvent.Type.DRAW_REQUESTED);
        when(idempotency.claim(event.eventId())).thenReturn(true);
        doThrow(new IllegalStateException("db down")).when(drawService).runDraw(GROUP);
        assertThatThrownBy(() -> consumer.onEvent(event)).isInstanceOf(IllegalStateException.class);
        verify(idempotency).release(event.eventId());
    }

    @Test
    void onEvent_completedEvent_isIgnored() {
        consumer.onEvent(event(GroupEvent.Type.DRAW_COMPLETED));
        verifyNoInteractions(drawService, idempotency);
    }

    @Test
    void onEvent_missingFields_isRejected() {
        GroupEvent broken = new GroupEvent(null, null, 1, null, null, null);
        assertThatThrownBy(() -> consumer.onEvent(broken)).isInstanceOf(InvalidEventException.class);
        verifyNoInteractions(drawService);
    }
}
