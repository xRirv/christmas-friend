package com.apnbf5.christmasfriend.group;

import com.apnbf5.christmasfriend.group.dto.GroupSummaryDto;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface ExchangeGroupRepository extends JpaRepository<ExchangeGroup, UUID> {

    boolean existsByJoinCode(String joinCode);

    /** Row lock: joins, removals and draws on one group run one at a time. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select g from ExchangeGroup g where g.id = :id")
    Optional<ExchangeGroup> findByIdForUpdate(UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select g from ExchangeGroup g where g.joinCode = :joinCode")
    Optional<ExchangeGroup> findByJoinCodeForUpdate(String joinCode);

    @Query("""
            select g.id from ExchangeGroup g
            where g.status = com.apnbf5.christmasfriend.group.GroupStatus.DRAWING
              and g.drawRequestedAt < :cutoff
            """)
    List<UUID> findStuckDraws(Instant cutoff);

    @Query(value = """
            select new com.apnbf5.christmasfriend.group.dto.GroupSummaryDto(
                g.id, g.name, g.budgetInr, g.exchangeDate, g.status,
                case when g.ownerSub = :sub then true else false end,
                (select count(m) from Member m where m.groupId = g.id))
            from ExchangeGroup g
            where exists (select 1 from Member me where me.groupId = g.id and me.userSub = :sub)
            order by g.createdAt desc, g.id
            """,
            countQuery = "select count(m) from Member m where m.userSub = :sub")
    Page<GroupSummaryDto> findSummariesForUser(String sub, Pageable pageable);
}
