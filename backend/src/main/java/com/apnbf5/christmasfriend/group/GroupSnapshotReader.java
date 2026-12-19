package com.apnbf5.christmasfriend.group;

import com.apnbf5.christmasfriend.common.NotFoundException;
import com.apnbf5.christmasfriend.config.CacheConfig;
import java.util.UUID;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Separate bean so that @Cacheable is applied when GroupService calls it. */
@Component
public class GroupSnapshotReader {

    private final ExchangeGroupRepository groups;
    private final MemberRepository members;

    public GroupSnapshotReader(ExchangeGroupRepository groups, MemberRepository members) {
        this.groups = groups;
        this.members = members;
    }

    @Cacheable(cacheNames = CacheConfig.GROUPS, key = "#groupId")
    @Transactional(readOnly = true)
    public GroupSnapshot read(UUID groupId) {
        ExchangeGroup group = groups.findById(groupId).orElseThrow(() -> new NotFoundException("Group not found."));
        return GroupSnapshot.of(group, members.findByGroupIdOrderByJoinedAtAscIdAsc(groupId));
    }
}
