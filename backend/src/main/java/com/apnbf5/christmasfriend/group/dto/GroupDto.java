package com.apnbf5.christmasfriend.group.dto;

import com.apnbf5.christmasfriend.group.GroupSnapshot;
import com.apnbf5.christmasfriend.group.GroupStatus;
import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** isOwner means the caller is an organiser. joinCode is present only for them. */
public record GroupDto(UUID id, String name, @JsonInclude(JsonInclude.Include.NON_NULL) String joinCode,
                       int budgetInr, LocalDate exchangeDate, GroupStatus status, boolean isOwner,
                       int memberCount, List<MemberSummary> members) {

    public record MemberSummary(UUID id, String displayName, boolean isOrganiser) {
    }

    public static GroupDto forViewer(GroupSnapshot g, String sub) {
        boolean organiser = g.hasOrganiser(sub);
        return new GroupDto(g.id(), g.name(), organiser ? g.joinCode() : null, g.budgetInr(), g.exchangeDate(),
                g.status(), organiser, g.members().size(),
                g.members().stream().map(m -> new MemberSummary(m.id(), m.displayName(), m.organiser())).toList());
    }
}
