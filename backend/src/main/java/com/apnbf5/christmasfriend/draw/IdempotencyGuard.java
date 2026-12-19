package com.apnbf5.christmasfriend.draw;

import java.time.Duration;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

/** Remembers handled Kafka events for a day. If Redis is down, the group's status still prevents a second draw. */
@Component
public class IdempotencyGuard {

    private static final Logger log = LoggerFactory.getLogger(IdempotencyGuard.class);
    private static final Duration TTL = Duration.ofDays(1);

    private final StringRedisTemplate redis;

    public IdempotencyGuard(StringRedisTemplate redis) {
        this.redis = redis;
    }

    /** @return false if this event was already claimed */
    public boolean claim(UUID eventId) {
        try {
            return !Boolean.FALSE.equals(redis.opsForValue().setIfAbsent(key(eventId), "1", TTL));
        } catch (DataAccessException e) {
            log.warn("Idempotency check skipped, Redis unavailable: {}", e.getMessage());
            return true;
        }
    }

    /** Lets a retry through after a failed attempt. */
    public void release(UUID eventId) {
        try {
            redis.delete(key(eventId));
        } catch (DataAccessException e) {
            log.warn("Could not release event {}: {}", eventId, e.getMessage());
        }
    }

    private static String key(UUID eventId) {
        return "processed:" + eventId;
    }
}
