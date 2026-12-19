package com.apnbf5.christmasfriend.draw;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.BiPredicate;
import org.springframework.stereotype.Component;

/**
 * Shuffles the members and has each one gift the next, last to first. That is a single cycle,
 * so nobody draws themselves and everyone gives and receives exactly once.
 */
@Component
public class DrawAlgorithm {

    static final int MAX_SHUFFLES = 1000;
    private final SecureRandom random = new SecureRandom();

    /** @return giver to receiver, or empty if no shuffle avoided every excluded pair */
    public Optional<Map<UUID, UUID>> draw(List<UUID> memberIds, BiPredicate<UUID, UUID> excluded) {
        if (memberIds.size() < 2) {
            return Optional.empty();
        }
        List<UUID> order = new ArrayList<>(memberIds);
        for (int attempt = 0; attempt < MAX_SHUFFLES; attempt++) {
            Collections.shuffle(order, random);
            Map<UUID, UUID> pairs = new LinkedHashMap<>();
            for (int i = 0; i < order.size(); i++) {
                pairs.put(order.get(i), order.get((i + 1) % order.size()));
            }
            if (pairs.entrySet().stream().noneMatch(p -> excluded.test(p.getKey(), p.getValue()))) {
                return Optional.of(pairs);
            }
        }
        return Optional.empty();
    }
}
