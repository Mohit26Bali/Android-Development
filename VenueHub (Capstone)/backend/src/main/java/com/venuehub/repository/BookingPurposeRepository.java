package com.venuehub.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.venuehub.entity.BookingPurpose;

public interface BookingPurposeRepository extends JpaRepository<BookingPurpose, Long> {

    List<BookingPurpose> findByActiveTrueOrderByName();

    List<BookingPurpose> findAllByOrderByName();

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
