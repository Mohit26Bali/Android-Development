package com.campusconnect.repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

import com.campusconnect.entity.ItemCategory;
import com.campusconnect.entity.ItemStatus;
import com.campusconnect.entity.LostFoundItem;
import com.campusconnect.entity.ReportType;

public interface ItemRepository extends JpaRepository<LostFoundItem, Long> {

    /**
     * Newest first; a null filter means "all". Words are looked up in the text only when that text is public:
     * otherwise somebody could find out what is written about a phone by trying words.
     */
    @Query("""
            select i from LostFoundItem i join fetch i.location l
            where (:type is null or i.reportType = :type)
              and (:category is null or i.category = :category)
              and (:status is null or i.status = :status)
              and (:locationId is null or l.id = :locationId)
              and i.status <> com.campusconnect.entity.ItemStatus.WITHDRAWN
              and (:words is null or l.name like :words escape '!'
                   or ((i.reportType = com.campusconnect.entity.ReportType.LOST or i.category not in :sensitive)
                       and (i.itemName like :words escape '!' or i.description like :words escape '!')))
            order by i.createdAt desc, i.id desc
            """)
    List<LostFoundItem> search(@Param("type") ReportType type, @Param("category") ItemCategory category,
                               @Param("status") ItemStatus status, @Param("locationId") Long locationId,
                               @Param("words") String words, @Param("sensitive") Collection<ItemCategory> sensitive, Limit limit);

    @Query("select i from LostFoundItem i join fetch i.location where i.reporter.id = :userId order by i.createdAt desc, i.id desc")
    List<LostFoundItem> findMine(@Param("userId") Long userId);

    Optional<LostFoundItem> findByReference(String reference);

    Optional<LostFoundItem> findByClientKey(String clientKey);

    /** Everything that decides about an item locks it first, so two decisions never cross. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from LostFoundItem i where i.id = :id")
    Optional<LostFoundItem> lockById(@Param("id") Long id);

    @Query("""
            select i from LostFoundItem i join fetch i.location
            where i.reportType = :type and i.status = com.campusconnect.entity.ItemStatus.OPEN
              and i.category in :categories and i.eventDate between :from and :to
            order by i.eventDate desc
            """)
    List<LostFoundItem> findCandidates(@Param("type") ReportType type, @Param("categories") Collection<ItemCategory> categories,
                                       @Param("from") LocalDate from, @Param("to") LocalDate to, Limit limit);

    @Query("""
            select i from LostFoundItem i join fetch i.location
            where i.reportType = com.campusconnect.entity.ReportType.FOUND
              and i.status = com.campusconnect.entity.ItemStatus.OPEN
              and (i.eventDate < :before or i.receivedAt is null)
            order by i.eventDate, i.id
            """)
    List<LostFoundItem> findForDesk(@Param("before") LocalDate before, Limit limit);
}
