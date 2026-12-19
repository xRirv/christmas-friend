package com.apnbf5.christmasfriend.draw;

import com.apnbf5.christmasfriend.config.KafkaConfig;
import com.apnbf5.christmasfriend.group.events.GroupEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class DrawEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(DrawEventConsumer.class);

    private final DrawService drawService;
    private final IdempotencyGuard idempotency;

    public DrawEventConsumer(DrawService drawService, IdempotencyGuard idempotency) {
        this.drawService = drawService;
        this.idempotency = idempotency;
    }

    @KafkaListener(topics = KafkaConfig.TOPIC)
    public void onEvent(GroupEvent event) {
        if (event.eventId() == null || event.type() == null
                || event.payload() == null || event.payload().groupId() == null) {
            throw new InvalidEventException("Event is missing required fields");
        }
        if (event.type() != GroupEvent.Type.DRAW_REQUESTED) {
            return;
        }
        if (!idempotency.claim(event.eventId())) {
            log.info("Skipping duplicate event {}", event.eventId());
            return;
        }
        try {
            drawService.runDraw(event.payload().groupId());
        } catch (RuntimeException e) {
            idempotency.release(event.eventId());
            throw e;
        }
    }
}
