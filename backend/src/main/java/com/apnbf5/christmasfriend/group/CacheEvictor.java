package com.apnbf5.christmasfriend.group;

import com.apnbf5.christmasfriend.config.CacheConfig;
import com.apnbf5.christmasfriend.group.events.AssignmentChanged;
import com.apnbf5.christmasfriend.group.events.GroupChanged;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/** Evicts after commit; evicting earlier would let readers re-cache the old row while the write is pending. */
@Component
public class CacheEvictor {

    @TransactionalEventListener
    @CacheEvict(cacheNames = CacheConfig.GROUPS, key = "#event.groupId()")
    public void on(GroupChanged event) {
        // The annotation does the work.
    }

    @TransactionalEventListener
    @CacheEvict(cacheNames = CacheConfig.ASSIGNMENTS, key = "#event.groupId() + ':' + #event.giverSub()")
    public void on(AssignmentChanged event) {
        // The annotation does the work.
    }
}
