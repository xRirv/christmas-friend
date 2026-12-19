package com.apnbf5.christmasfriend.group.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record CreateGroupRequest(
        @NotBlank @Size(min = 3, max = 60) String name,
        @NotNull @Min(100) @Max(10000) Integer budgetInr,
        @NotNull LocalDate exchangeDate,
        @NotBlank @Size(min = 2, max = 40) String displayName) {

    public CreateGroupRequest {
        name = name == null ? null : name.strip();
        displayName = displayName == null ? null : displayName.strip();
    }
}
