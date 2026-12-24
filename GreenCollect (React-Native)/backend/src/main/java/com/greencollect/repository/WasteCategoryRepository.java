package com.greencollect.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.greencollect.entity.WasteCategory;

public interface WasteCategoryRepository extends JpaRepository<WasteCategory, Long> {

    List<WasteCategory> findByActiveTrueOrderById();
}
