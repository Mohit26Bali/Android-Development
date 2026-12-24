package com.greencollect.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.greencollect.entity.Society;

public interface SocietyRepository extends JpaRepository<Society, Long> {

    List<Society> findAllByOrderByName();
}
