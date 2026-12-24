package com.eventhive.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.eventhive.entity.Event;
import com.eventhive.entity.EventCategory;
import com.eventhive.entity.EventStatus;

import jakarta.persistence.LockModeType;

public interface EventRepository extends JpaRepository<Event, Long> {

    /** Not started and not called off, soonest first. A null filter means "all". */
    @Query("""
            select e from Event e join fetch e.organiser
            where e.status = com.eventhive.entity.EventStatus.OPEN and e.startTime > :now
              and (:category is null or e.category = :category)
              and (:words is null or e.title like :words escape '!' or e.venue like :words escape '!'
                   or e.description like :words escape '!')
            order by e.startTime, e.id
            """)
    List<Event> upcoming(@Param("now") Instant now, @Param("category") EventCategory category, @Param("words") String words, Limit limit);

    @Query("select e from Event e join fetch e.organiser where e.organiser.id = :userId order by e.startTime desc, e.id desc")
    List<Event> findHostedBy(@Param("userId") Long userId, Limit limit);

    /** Everything that changes seats locks the event first, so two people never get the same last seat. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Event e where e.id = :id")
    Optional<Event> lockById(@Param("id") Long id);

    boolean existsByStatusAndStartTimeAfter(EventStatus status, Instant now);
}
