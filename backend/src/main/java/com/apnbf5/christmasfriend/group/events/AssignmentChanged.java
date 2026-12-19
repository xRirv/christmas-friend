package com.apnbf5.christmasfriend.group.events;

import java.util.UUID;

/** In-process signal: what this giver sees about their recipient is out of date. */
public record AssignmentChanged(UUID groupId, String giverSub) {
}
