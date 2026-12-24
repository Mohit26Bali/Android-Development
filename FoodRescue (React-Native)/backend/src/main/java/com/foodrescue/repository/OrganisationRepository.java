package com.foodrescue.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.foodrescue.entity.Organisation;

public interface OrganisationRepository extends JpaRepository<Organisation, Long> {

    List<Organisation> findByActiveTrueOrderByNameAsc();
}
