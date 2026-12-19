package com.apnbf5.christmasfriend.draw;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import java.util.UUID;

@Entity
public class Assignment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    private UUID groupId;
    private UUID giverMemberId;
    private UUID receiverMemberId;

    protected Assignment() {
    }

    public Assignment(UUID groupId, UUID giverMemberId, UUID receiverMemberId) {
        this.groupId = groupId;
        this.giverMemberId = giverMemberId;
        this.receiverMemberId = receiverMemberId;
    }

    public UUID getGiverMemberId() {
        return giverMemberId;
    }

    public UUID getReceiverMemberId() {
        return receiverMemberId;
    }
}
