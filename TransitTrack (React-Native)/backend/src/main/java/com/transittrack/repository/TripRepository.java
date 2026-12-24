package com.transittrack.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.transittrack.entity.Trip;

public interface TripRepository extends JpaRepository<Trip, Long> {

    List<Trip> findByRouteIdOrderByStartTime(Long routeId);
}
