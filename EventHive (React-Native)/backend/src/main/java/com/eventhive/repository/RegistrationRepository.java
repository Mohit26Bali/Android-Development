package com.eventhive.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.eventhive.entity.Registration;
import com.eventhive.entity.RegistrationStatus;

public interface RegistrationRepository extends JpaRepository<Registration, Long> {

    record Count(Long eventId, RegistrationStatus status, Long number) {
    }

    @Query("""
            select new com.eventhive.repository.RegistrationRepository$Count(r.event.id, r.status, count(r)) from Registration r
            where r.event.id in :eventIds and r.status <> com.eventhive.entity.RegistrationStatus.CANCELLED
            group by r.event.id, r.status
            """)
    List<Count> count(@Param("eventIds") Collection<Long> eventIds);

    int countByEventIdAndStatus(Long eventId, RegistrationStatus status);

    @Query("select count(r) from Registration r where r.event.id = :eventId and r.status = com.eventhive.entity.RegistrationStatus.WAITING and r.id <= :id")
    int placeInLine(@Param("eventId") Long eventId, @Param("id") Long id);

    @Query("""
            select r from Registration r where r.event.id = :eventId and r.status = com.eventhive.entity.RegistrationStatus.WAITING
            order by r.id
            """)
    List<Registration> findWaiting(@Param("eventId") Long eventId);

    @Query("""
            select r from Registration r where r.user.id = :userId and r.event.id in :eventIds
              and r.status <> com.eventhive.entity.RegistrationStatus.CANCELLED
            """)
    List<Registration> findCurrent(@Param("userId") Long userId, @Param("eventIds") Collection<Long> eventIds);

    @Query("""
            select count(r) > 0 from Registration r where r.event.id = :eventId and (r.user.id = :userId or r.contactKey = :contactKey)
              and r.status <> com.eventhive.entity.RegistrationStatus.CANCELLED
            """)
    boolean isRegistered(@Param("eventId") Long eventId, @Param("userId") Long userId, @Param("contactKey") String contactKey);

    @Query("""
            select r from Registration r join fetch r.event e join fetch e.organiser
            where r.user.id = :userId and (:contactKey is null or r.contactKey = :contactKey)
            order by e.startTime, r.id
            """)
    List<Registration> findMine(@Param("userId") Long userId, @Param("contactKey") String contactKey);

    @Query("""
            select r from Registration r where r.event.id = :eventId and r.status <> com.eventhive.entity.RegistrationStatus.CANCELLED
            order by r.id
            """)
    List<Registration> findPeople(@Param("eventId") Long eventId);

    Optional<Registration> findByClientKeyAndUserId(String clientKey, Long userId);

    /** The event to lock before the registration itself is read. Only for the person it belongs to. */
    @Query("select r.event.id from Registration r where r.id = :id and r.user.id = :userId")
    Optional<Long> findEventId(@Param("id") Long id, @Param("userId") Long userId);
}
