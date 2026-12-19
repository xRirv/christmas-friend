package com.apnbf5.christmasfriend.draw;

import com.apnbf5.christmasfriend.config.KafkaConfig;
import com.apnbf5.christmasfriend.group.events.GroupEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Sends to Kafka only after the database commit, keyed by group to keep per-group order.
 * A failed send is logged, not thrown: the commit already happened and StuckDrawSweeper recovers the group.
 */
@Component
public class GroupEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(GroupEventPublisher.class);

    private final KafkaTemplate<String, GroupEvent> kafka;

    public GroupEventPublisher(KafkaTemplate<String, GroupEvent> kafka) {
        this.kafka = kafka;
    }

    @TransactionalEventListener
    public void publish(GroupEvent event) {
        try {
            kafka.send(KafkaConfig.TOPIC, event.payload().groupId().toString(), event)
                    .whenComplete((result, error) -> {
                        if (error != null) {
                            log.error("Could not send {} {}", event.type(), event.eventId(), error);
                        }
                    });
        } catch (RuntimeException e) {
            log.error("Could not send {} {}", event.type(), event.eventId(), e);
        }
    }
}
