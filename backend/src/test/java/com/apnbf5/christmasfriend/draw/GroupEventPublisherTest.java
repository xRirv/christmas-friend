package com.apnbf5.christmasfriend.draw;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.apnbf5.christmasfriend.group.GroupStatus;
import com.apnbf5.christmasfriend.group.events.GroupEvent;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.kafka.KafkaException;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@ExtendWith(MockitoExtension.class)
class GroupEventPublisherTest {

    @Mock KafkaTemplate<String, GroupEvent> kafka;
    @InjectMocks GroupEventPublisher publisher;

    private final GroupEvent event = GroupEvent.of(GroupEvent.Type.DRAW_REQUESTED, Instant.EPOCH, "owner",
            new GroupEvent.Payload(UUID.randomUUID(), GroupStatus.DRAWING, null));

    @Test
    void publish_event_sendsEnvelopeKeyedByGroup() {
        when(kafka.send(any(), any(), any())).thenReturn(new CompletableFuture<>());
        publisher.publish(event);
        verify(kafka).send("christmas-friend.group.events", event.payload().groupId().toString(), event);
    }

    @Test
    void publish_kafkaDown_doesNotThrow() {
        when(kafka.send(any(), any(), any())).thenThrow(new KafkaException("down"));
        assertThatCode(() -> publisher.publish(event)).doesNotThrowAnyException();
    }

    @Test
    void publish_always_runsAfterCommit() throws Exception {
        var listener = GroupEventPublisher.class.getMethod("publish", GroupEvent.class)
                .getAnnotation(TransactionalEventListener.class);
        assertThat(listener.phase()).isEqualTo(TransactionPhase.AFTER_COMMIT);
    }
}
