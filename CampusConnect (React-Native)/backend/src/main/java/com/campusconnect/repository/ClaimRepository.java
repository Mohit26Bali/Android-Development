package com.campusconnect.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.campusconnect.entity.Claim;
import com.campusconnect.entity.ClaimStatus;

public interface ClaimRepository extends JpaRepository<Claim, Long> {

    List<Claim> findByItemIdOrderByCreatedAt(Long itemId);

    List<Claim> findByItemIdAndStatus(Long itemId, ClaimStatus status);

    @Query("select c from Claim c join fetch c.item where c.claimant.id = :userId order by c.createdAt desc, c.id desc")
    List<Claim> findMine(@Param("userId") Long userId);

    @Query("select c from Claim c join fetch c.item where c.status = :status and c.handedOverAt is null order by c.createdAt, c.id")
    List<Claim> findOpen(@Param("status") ClaimStatus status, Limit limit);

    Optional<Claim> findByReference(String reference);

    Optional<Claim> findByClientKey(String clientKey);

    /** The item to lock before the claim itself is read. */
    @Query("select c.item.id from Claim c where c.id = :id")
    Optional<Long> findItemId(@Param("id") Long id);

    boolean existsByItemIdAndClaimantId(Long itemId, Long claimantId);

    boolean existsByItemIdAndContact(Long itemId, String contact);
}
