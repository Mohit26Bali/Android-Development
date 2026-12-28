package com.venuehub.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.venuehub.entity.GalleryPhoto;

public interface GalleryPhotoRepository extends JpaRepository<GalleryPhoto, Long> {

    List<GalleryPhoto> findByFacilityIdOrderByIdAsc(Long facilityId);

    long countByFacilityId(Long facilityId);
}
