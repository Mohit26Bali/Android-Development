package com.campusconnect.service;

import java.util.Arrays;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.campusconnect.dto.response.CategoryResponse;
import com.campusconnect.dto.response.LocationResponse;
import com.campusconnect.entity.ItemCategory;
import com.campusconnect.repository.LocationRepository;

@Service
@Transactional(readOnly = true)
public class CatalogService {

    private final LocationRepository locations;

    public CatalogService(LocationRepository locations) {
        this.locations = locations;
    }

    public List<LocationResponse> locations() {
        return locations.findByActiveTrueOrderByName().stream().map(LocationResponse::from).toList();
    }

    public List<CategoryResponse> categories() {
        return Arrays.stream(ItemCategory.values()).map(CategoryResponse::from).toList();
    }
}
