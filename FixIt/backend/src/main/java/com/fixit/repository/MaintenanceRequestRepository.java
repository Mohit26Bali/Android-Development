package com.fixit.repository;

import com.fixit.entity.MaintenanceRequest;
import com.fixit.entity.Priority;
import com.fixit.entity.Status;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MaintenanceRequestRepository extends JpaRepository<MaintenanceRequest, Long> {

    /**
     * One query serves both roles: residentId is null for technicians (see everything) and the caller's id for
     * residents (see only their own). Status, priority and the search text are all optional.
     */
    @Query("""
            select r from MaintenanceRequest r
            where (:residentId is null or r.resident.id = :residentId)
              and (:status is null or r.status = :status)
              and (:priority is null or r.priority = :priority)
              and (:q is null or lower(r.title) like :q or lower(r.location) like :q or lower(r.category) like :q)
            order by r.createdAt desc
            """)
    List<MaintenanceRequest> search(@Param("residentId") Long residentId, @Param("status") Status status,
                                    @Param("priority") Priority priority, @Param("q") String q);
}
