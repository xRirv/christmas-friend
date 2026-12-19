package com.apnbf5.christmasfriend.draw;

import com.apnbf5.christmasfriend.draw.dto.AssignmentDto;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface AssignmentRepository extends JpaRepository<Assignment, UUID> {

    /** Looks up by the giver's own sub, so a caller can only ever reach their own recipient. */
    @Query("""
            select new com.apnbf5.christmasfriend.draw.dto.AssignmentDto(
                receiver.displayName, receiver.wishlist, g.budgetInr, g.exchangeDate)
            from Assignment a
            join Member giver on giver.id = a.giverMemberId
            join Member receiver on receiver.id = a.receiverMemberId
            join ExchangeGroup g on g.id = a.groupId
            where a.groupId = :groupId and giver.userSub = :sub
              and g.status = com.apnbf5.christmasfriend.group.GroupStatus.DRAWN
            """)
    Optional<AssignmentDto> findForGiver(UUID groupId, String sub);

    @Query("""
            select giver.userSub from Assignment a join Member giver on giver.id = a.giverMemberId
            where a.receiverMemberId = :receiverMemberId
            """)
    Optional<String> findGiverSub(UUID receiverMemberId);
}
