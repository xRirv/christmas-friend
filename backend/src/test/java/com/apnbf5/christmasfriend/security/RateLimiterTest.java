package com.apnbf5.christmasfriend.security;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

@ExtendWith(MockitoExtension.class)
class RateLimiterTest {

    @Mock StringRedisTemplate redis;
    @Mock ValueOperations<String, String> values;
    private RateLimiter limiter;

    @BeforeEach
    void setUp() {
        limiter = new RateLimiter(redis, Clock.fixed(Instant.ofEpochSecond(135), ZoneOffset.UTC));
        when(redis.opsForValue()).thenReturn(values);
    }

    @Test
    void check_firstHit_setsExpiry() {
        when(values.increment("rate:join:user-1:2")).thenReturn(1L);
        limiter.check("join", "user-1", 10);
        verify(redis).expire("rate:join:user-1:2", Duration.ofSeconds(60));
    }

    @Test
    void check_atLimit_isAllowed() {
        when(values.increment(anyString())).thenReturn(10L);
        assertThatCode(() -> limiter.check("join", "user-1", 10)).doesNotThrowAnyException();
        verify(redis, never()).expire(anyString(), any(Duration.class));
    }

    @Test
    void check_overLimit_throwsWithSecondsLeftInWindow() {
        when(values.increment(anyString())).thenReturn(11L);
        assertThatThrownBy(() -> limiter.check("join", "user-1", 10))
                .isInstanceOfSatisfying(RateLimitExceededException.class,
                        e -> org.assertj.core.api.Assertions.assertThat(e.retryAfterSeconds()).isEqualTo(45));
    }

    @Test
    void check_redisDown_failsOpen() {
        when(values.increment(anyString())).thenThrow(new RedisConnectionFailureException("down"));
        assertThatCode(() -> limiter.check("join", "user-1", 10)).doesNotThrowAnyException();
    }
}
