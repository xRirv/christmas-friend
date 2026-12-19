package com.apnbf5.christmasfriend.group.events;

import java.util.UUID;

/** In-process signal: the cached view of this group is out of date. */
public record GroupChanged(UUID groupId) {
}
