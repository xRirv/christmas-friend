package com.apnbf5.christmasfriend.group;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import java.time.Instant;
import java.util.UUID;

@Entity
public class Member {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    private UUID groupId;
    private String userSub;
    private String displayName;
    private String wishlist = "";
    private Instant joinedAt;
    private boolean organiser;

    protected Member() {
    }

    public Member(UUID groupId, String userSub, String displayName, Instant joinedAt) {
        this.groupId = groupId;
        this.userSub = userSub;
        this.displayName = displayName;
        this.joinedAt = joinedAt;
    }

    public void updateWishlist(String wishlist) {
        this.wishlist = wishlist;
    }

    public void setOrganiser(boolean organiser) {
        this.organiser = organiser;
    }

    public boolean isOrganiser() {
        return organiser;
    }

    public UUID getId() {
        return id;
    }

    public UUID getGroupId() {
        return groupId;
    }

    public String getUserSub() {
        return userSub;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getWishlist() {
        return wishlist;
    }
}
