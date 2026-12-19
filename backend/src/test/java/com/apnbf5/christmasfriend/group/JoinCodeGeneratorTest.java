package com.apnbf5.christmasfriend.group;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.RepeatedTest;

class JoinCodeGeneratorTest {

    @RepeatedTest(50)
    void next_always_usesUnambiguousCharacters() {
        assertThat(new JoinCodeGenerator().next()).matches("[A-HJ-NP-Z2-9]{6}");
    }
}
