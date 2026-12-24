package com.campusconnect.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.campusconnect.entity.CampusLocation;

public interface LocationRepository extends JpaRepository<CampusLocation, Long> {

    List<CampusLocation> findByActiveTrueOrderByName();
}
