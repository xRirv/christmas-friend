package com.apnbf5.christmasfriend.draw;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

@ExtendWith(MockitoExtension.class)
class IdempotencyGuardTest {

    @Mock StringRedisTemplate redis;
    @Mock ValueOperations<String, String> values;
    @InjectMocks IdempotencyGuard guard;

    private final UUID id = UUID.randomUUID();

    @Test
    void claim_firstThenRepeat_allowsOnlyFirst() {
        when(redis.opsForValue()).thenReturn(values);
        when(values.setIfAbsent("processed:" + id, "1", Duration.ofDays(1))).thenReturn(true, false);
        assertThat(guard.claim(id)).isTrue();
        assertThat(guard.claim(id)).isFalse();
    }

    @Test
    void claim_redisDown_allowsProcessing() {
        when(redis.opsForValue()).thenThrow(new RedisConnectionFailureException("down"));
        assertThat(guard.claim(id)).isTrue();
    }
}
