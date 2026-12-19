package com.apnbf5.christmasfriend.group.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record WishlistRequest(@NotNull @Size(max = 500) String wishlist) {
}
