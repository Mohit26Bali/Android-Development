package com.campusconnect.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.campusconnect.entity.ItemPhoto;

public interface PhotoRepository extends JpaRepository<ItemPhoto, Long> {
}
