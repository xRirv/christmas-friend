package com.apnbf5.christmasfriend.draw;

import com.apnbf5.christmasfriend.group.ExchangeGroupRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Without this, a lost DRAW_REQUESTED event would leave a group in DRAWING for ever. */
@Component
public class StuckDrawSweeper {

    private final ExchangeGroupRepository groups;
    private final DrawService drawService;
    private final Clock clock;
    private final Duration timeout;

    public StuckDrawSweeper(ExchangeGroupRepository groups, DrawService drawService, Clock clock,
                            @Value("${app.draw.timeout}") Duration timeout) {
        this.groups = groups;
        this.drawService = drawService;
        this.clock = clock;
        this.timeout = timeout;
    }

    @Scheduled(fixedDelayString = "${app.draw.sweep-interval}", initialDelayString = "${app.draw.sweep-interval}")
    public void sweep() {
        Instant cutoff = clock.instant().minus(timeout);
        groups.findStuckDraws(cutoff).forEach(id -> drawService.failIfStuck(id, cutoff));
    }
}
