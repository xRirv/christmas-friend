package com.apnbf5.christmasfriend.group;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "exchange_group")
public class ExchangeGroup {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    private String name;
    private String joinCode;
    private int budgetInr;
    private LocalDate exchangeDate;
    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private GroupStatus status;
    private String failureReason;
    private String ownerSub;
    private Instant createdAt;
    private Instant drawRequestedAt;

    protected ExchangeGroup() {
    }

    public ExchangeGroup(String name, String joinCode, int budgetInr, LocalDate exchangeDate,
                         String ownerSub, Instant createdAt) {
        this.name = name;
        this.joinCode = joinCode;
        this.budgetInr = budgetInr;
        this.exchangeDate = exchangeDate;
        this.ownerSub = ownerSub;
        this.createdAt = createdAt;
        this.status = GroupStatus.OPEN;
    }

    public boolean wasCreatedBy(String sub) {
        return ownerSub.equals(sub);
    }

    public boolean canStartDraw() {
        return status == GroupStatus.OPEN || status == GroupStatus.FAILED;
    }

    public void startDraw(Instant now) {
        status = GroupStatus.DRAWING;
        failureReason = null;
        drawRequestedAt = now;
    }

    public void completeDraw() {
        status = GroupStatus.DRAWN;
    }

    public void failDraw(String reason) {
        status = GroupStatus.FAILED;
        failureReason = reason;
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getJoinCode() {
        return joinCode;
    }

    public int getBudgetInr() {
        return budgetInr;
    }

    public LocalDate getExchangeDate() {
        return exchangeDate;
    }

    public GroupStatus getStatus() {
        return status;
    }

    public String getFailureReason() {
        return failureReason;
    }

    public String getOwnerSub() {
        return ownerSub;
    }

    public Instant getDrawRequestedAt() {
        return drawRequestedAt;
    }
}
