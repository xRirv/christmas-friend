package com.apnbf5.christmasfriend.group.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Locale;

public record JoinGroupRequest(
        @NotNull @Pattern(regexp = "[A-HJ-NP-Z2-9]{6}", message = "must be a 6-character join code") String joinCode,
        @NotBlank @Size(min = 2, max = 40) String displayName) {

    public JoinGroupRequest {
        joinCode = joinCode == null ? null : joinCode.strip().toUpperCase(Locale.ROOT);
        displayName = displayName == null ? null : displayName.strip();
    }
}
