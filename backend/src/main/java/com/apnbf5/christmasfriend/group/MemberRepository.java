package com.apnbf5.christmasfriend.group;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MemberRepository extends JpaRepository<Member, UUID> {

    List<Member> findByGroupIdOrderByJoinedAtAscIdAsc(UUID groupId);

    Optional<Member> findByGroupIdAndUserSub(UUID groupId, String userSub);

    Optional<Member> findByIdAndGroupId(UUID id, UUID groupId);

    boolean existsByGroupIdAndUserSub(UUID groupId, String userSub);

    long countByGroupId(UUID groupId);

    boolean existsByGroupIdAndOrganiserTrueAndIdNot(UUID groupId, UUID id);
}
