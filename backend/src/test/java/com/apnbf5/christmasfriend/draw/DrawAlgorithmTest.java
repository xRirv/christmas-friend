package com.apnbf5.christmasfriend.draw;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class DrawAlgorithmTest {

    private final DrawAlgorithm algorithm = new DrawAlgorithm();

    private static List<UUID> members(int n) {
        return Stream.generate(UUID::randomUUID).limit(n).toList();
    }

    @ParameterizedTest
    @ValueSource(ints = {3, 4, 10, 60})
    void draw_anySize_formsOneCycleThroughEveryone(int size) {
        List<UUID> members = members(size);
        Map<UUID, UUID> pairs = algorithm.draw(members, (a, b) -> false).orElseThrow();

        Set<UUID> visited = new HashSet<>();
        UUID current = members.getFirst();
        while (visited.add(current)) {
            current = pairs.get(current);
        }
        assertThat(current).isEqualTo(members.getFirst());
        assertThat(visited).containsExactlyInAnyOrderElementsOf(members);
    }

    @RepeatedTest(20)
    void draw_withExclusion_neverPairsThem() {
        List<UUID> m = members(5);
        Set<UUID> excluded = Set.of(m.get(0), m.get(1));
        Map<UUID, UUID> pairs = algorithm.draw(m, (a, b) -> excluded.contains(a) && excluded.contains(b)).orElseThrow();
        assertThat(pairs.get(m.get(0))).isNotEqualTo(m.get(1));
        assertThat(pairs.get(m.get(1))).isNotEqualTo(m.get(0));
    }

    @Test
    void draw_impossibleExclusions_returnsEmpty() {
        assertThat(algorithm.draw(members(4), (a, b) -> true)).isEmpty();
    }
}
