package com.apnbf5.christmasfriend.group;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * What we cache per group. It is the same for every viewer and stays inside the server;
 * GroupDto.forViewer turns it into what one caller is allowed to see.
 */
public record GroupSnapshot(UUID id, String name, String joinCode, int budgetInr, LocalDate exchangeDate,
                            GroupStatus status, String ownerSub, List<SnapshotMember> members) {

    public record SnapshotMember(UUID id, String userSub, String displayName) {
    }

    public static GroupSnapshot of(ExchangeGroup g, List<Member> members) {
        return new GroupSnapshot(g.getId(), g.getName(), g.getJoinCode(), g.getBudgetInr(), g.getExchangeDate(),
                g.getStatus(), g.getOwnerSub(),
                members.stream().map(m -> new SnapshotMember(m.getId(), m.getUserSub(), m.getDisplayName())).toList());
    }

    public boolean hasMember(String sub) {
        return members.stream().anyMatch(m -> m.userSub().equals(sub));
    }
}
