package com.transittrack.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.transittrack.entity.BusRoute;

public interface BusRouteRepository extends JpaRepository<BusRoute, Long> {

    List<BusRoute> findByActiveTrueOrderByRouteNumber();

    /** Matches the route's own text and also the names of its stops. The caller escapes % and _ with '!'. */
    @Query("""
            select r from BusRoute r
            where r.active = true and (
                lower(r.routeNumber) like :pattern escape '!'
                or lower(r.displayName) like :pattern escape '!'
                or exists (select 1 from RouteStop rs
                           where rs.route = r and lower(rs.stop.name) like :pattern escape '!'))
            order by r.routeNumber
            """)
    List<BusRoute> searchActive(@Param("pattern") String pattern);
}
