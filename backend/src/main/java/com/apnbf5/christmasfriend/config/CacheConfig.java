package com.apnbf5.christmasfriend.config;

import com.apnbf5.christmasfriend.draw.dto.AssignmentDto;
import com.apnbf5.christmasfriend.group.GroupSnapshot;
import java.time.Duration;
import org.springframework.boot.cache.autoconfigure.RedisCacheManagerBuilderCustomizer;
import org.springframework.cache.annotation.CachingConfigurer;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.interceptor.CacheErrorHandler;
import org.springframework.cache.interceptor.LoggingCacheErrorHandler;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.serializer.JacksonJsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext.SerializationPair;

@Configuration
@EnableCaching
public class CacheConfig implements CachingConfigurer {

    /** Change the suffix when GroupSnapshot changes, so a new version never reads old entries. */
    public static final String GROUPS = "groups-v2";
    public static final String ASSIGNMENTS = "assignments";

    /** One typed JSON serializer per cache, so no class names are stored in or read from Redis. */
    @Bean
    RedisCacheManagerBuilderCustomizer cacheCustomizer() {
        return builder -> builder
                .disableCreateOnMissingCache()
                .withCacheConfiguration(GROUPS, json(GroupSnapshot.class))
                .withCacheConfiguration(ASSIGNMENTS, json(AssignmentDto.class));
    }

    private static RedisCacheConfiguration json(Class<?> type) {
        return RedisCacheConfiguration.defaultCacheConfig()
                .prefixCacheNameWith("app:")
                .entryTtl(Duration.ofMinutes(10))
                .disableCachingNullValues()
                .serializeValuesWith(SerializationPair.fromSerializer(new JacksonJsonRedisSerializer<>(type)));
    }

    /** Fail open: a Redis error is logged and the request continues against the database. */
    @Override
    public CacheErrorHandler errorHandler() {
        return new LoggingCacheErrorHandler();
    }
}
