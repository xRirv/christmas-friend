package com.apnbf5.christmasfriend.draw.dto;

import java.time.LocalDate;

public record AssignmentDto(String receiverDisplayName, String receiverWishlist, int budgetInr,
                            LocalDate exchangeDate) {
}
