package com.transittrack.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.transittrack.entity.BusStop;

public interface BusStopRepository extends JpaRepository<BusStop, Long> {

    List<BusStop> findAllByOrderByName();
}
