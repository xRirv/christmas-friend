package com.apnbf5.christmasfriend.group.events;

import com.apnbf5.christmasfriend.group.GroupStatus;
import java.time.Instant;
import java.util.UUID;

/** Kafka envelope. The payload never says who was paired with whom. */
public record GroupEvent(UUID eventId, Type type, int version, Instant occurredAt, String ownerSub, Payload payload) {

    public enum Type {
        DRAW_REQUESTED, DRAW_COMPLETED
    }

    public record Payload(UUID groupId, GroupStatus status, String failureReason) {
    }

    public static GroupEvent of(Type type, Instant now, String ownerSub, Payload payload) {
        return new GroupEvent(UUID.randomUUID(), type, 1, now, ownerSub, payload);
    }
}
