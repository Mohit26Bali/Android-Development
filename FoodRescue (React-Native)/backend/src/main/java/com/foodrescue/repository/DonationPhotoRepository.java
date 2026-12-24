package com.foodrescue.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.foodrescue.entity.DonationPhoto;

public interface DonationPhotoRepository extends JpaRepository<DonationPhoto, Long> {
}
