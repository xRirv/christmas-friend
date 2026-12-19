package com.apnbf5.christmasfriend.config;

import com.apnbf5.christmasfriend.security.CurrentUser;
import com.apnbf5.christmasfriend.security.RateLimitInterceptor;
import com.apnbf5.christmasfriend.security.RateLimitProperties;
import com.apnbf5.christmasfriend.security.RateLimiter;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
@EnableConfigurationProperties(RateLimitProperties.class)
public class WebConfig implements WebMvcConfigurer {

    private final RateLimiter limiter;
    private final RateLimitProperties limits;
    private final CurrentUser currentUser;

    public WebConfig(RateLimiter limiter, RateLimitProperties limits, CurrentUser currentUser) {
        this.limiter = limiter;
        this.limits = limits;
        this.currentUser = currentUser;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new RateLimitInterceptor(limiter, limits, currentUser))
                .addPathPatterns("/api/**")
                .excludePathPatterns("/api/v1/public/**");
    }
}
