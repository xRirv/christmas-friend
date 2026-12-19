package com.apnbf5.christmasfriend.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("app.rate-limit")
public record RateLimitProperties(int requestsPerMinute, int joinPerMinute, int drawPerMinute) {
}
