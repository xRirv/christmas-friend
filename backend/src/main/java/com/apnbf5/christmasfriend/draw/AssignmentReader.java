package com.apnbf5.christmasfriend.draw;

import com.apnbf5.christmasfriend.common.NotFoundException;
import com.apnbf5.christmasfriend.config.CacheConfig;
import com.apnbf5.christmasfriend.draw.dto.AssignmentDto;
import java.util.UUID;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Separate bean so that @Cacheable is applied. The key includes the caller, so entries are never shared. */
@Component
public class AssignmentReader {

    private final AssignmentRepository assignments;

    public AssignmentReader(AssignmentRepository assignments) {
        this.assignments = assignments;
    }

    @Cacheable(cacheNames = CacheConfig.ASSIGNMENTS, key = "#groupId + ':' + #sub")
    @Transactional(readOnly = true)
    public AssignmentDto read(UUID groupId, String sub) {
        return assignments.findForGiver(groupId, sub)
                .orElseThrow(() -> new NotFoundException("No assignment yet."));
    }
}
