package com.apnbf5.christmasfriend.draw.dto;

import com.apnbf5.christmasfriend.group.GroupStatus;
import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record DrawStatusDto(GroupStatus status, String failureReason) {
}
