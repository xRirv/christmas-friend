package com.apnbf5.christmasfriend.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.HandlerMapping;

public class RateLimitInterceptor implements HandlerInterceptor {

    private final RateLimiter limiter;
    private final RateLimitProperties limits;
    private final CurrentUser currentUser;

    public RateLimitInterceptor(RateLimiter limiter, RateLimitProperties limits, CurrentUser currentUser) {
        this.limiter = limiter;
        this.limits = limits;
        this.currentUser = currentUser;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        String route = request.getMethod() + " " + request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
        String sub = currentUser.sub();
        switch (route) {
            case "POST /api/v1/groups/join" -> limiter.check("join", sub, limits.joinPerMinute());
            case "POST /api/v1/groups/{id}/draw" -> limiter.check("draw", sub, limits.drawPerMinute());
            default -> limiter.check("api", sub, limits.requestsPerMinute());
        }
        return true;
    }
}
