package com.transittrack.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.transittrack.entity.RouteStop;

public interface RouteStopRepository extends JpaRepository<RouteStop, Long> {

    @Query("select rs from RouteStop rs join fetch rs.stop where rs.route.id = :routeId order by rs.sequenceNumber")
    List<RouteStop> findOrdered(@Param("routeId") Long routeId);

    /** Every active route's stops, for screens that show several routes at once. */
    @Query("""
            select rs from RouteStop rs join fetch rs.stop join fetch rs.route r
            where r.active = true order by r.routeNumber, rs.sequenceNumber
            """)
    List<RouteStop> findAllOnActiveRoutes();

    boolean existsByRouteIdAndStopId(Long routeId, Long stopId);
}
