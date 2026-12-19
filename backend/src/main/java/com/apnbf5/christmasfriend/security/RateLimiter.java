package com.apnbf5.christmasfriend.security;

import java.time.Clock;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

/** Fixed one-minute window per user and endpoint group. Lets requests through if Redis is down. */
@Component
public class RateLimiter {

    private static final Logger log = LoggerFactory.getLogger(RateLimiter.class);
    private static final long WINDOW_SECONDS = 60;

    private final StringRedisTemplate redis;
    private final Clock clock;

    public RateLimiter(StringRedisTemplate redis, Clock clock) {
        this.redis = redis;
        this.clock = clock;
    }

    public void check(String endpointGroup, String sub, int limit) {
        long now = clock.instant().getEpochSecond();
        String key = "rate:" + endpointGroup + ":" + sub + ":" + now / WINDOW_SECONDS;
        Long count;
        try {
            count = redis.opsForValue().increment(key);
            if (count != null && count == 1) {
                redis.expire(key, Duration.ofSeconds(WINDOW_SECONDS));
            }
        } catch (DataAccessException e) {
            log.warn("Rate limiter skipped, Redis unavailable: {}", e.getMessage());
            return;
        }
        if (count != null && count > limit) {
            throw new RateLimitExceededException(WINDOW_SECONDS - now % WINDOW_SECONDS);
        }
    }
}
