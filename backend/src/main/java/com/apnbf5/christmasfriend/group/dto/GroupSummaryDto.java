package com.apnbf5.christmasfriend.group.dto;

import com.apnbf5.christmasfriend.group.GroupStatus;
import java.time.LocalDate;
import java.util.UUID;

public record GroupSummaryDto(UUID id, String name, int budgetInr, LocalDate exchangeDate, GroupStatus status,
                              boolean isOwner, long memberCount) {
}
