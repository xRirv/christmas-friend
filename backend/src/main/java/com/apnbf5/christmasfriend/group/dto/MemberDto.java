package com.apnbf5.christmasfriend.group.dto;

import java.util.UUID;

/** The caller's own membership. Never returned for anyone else, because it holds the wishlist. */
public record MemberDto(UUID id, String displayName, String wishlist) {
}
