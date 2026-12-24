package com.greencollect.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.greencollect.dto.response.CategoryResponse;
import com.greencollect.dto.response.SocietyResponse;
import com.greencollect.repository.SocietyRepository;
import com.greencollect.repository.WasteCategoryRepository;

/** Things everybody may read: accepted materials and societies. */
@Service
@Transactional(readOnly = true)
public class CatalogService {

    private final WasteCategoryRepository categories;
    private final SocietyRepository societies;

    public CatalogService(WasteCategoryRepository categories, SocietyRepository societies) {
        this.categories = categories;
        this.societies = societies;
    }

    public List<CategoryResponse> categories() {
        return categories.findByActiveTrueOrderById().stream().map(CategoryResponse::from).toList();
    }

    public List<SocietyResponse> societies() {
        return societies.findAllByOrderByName().stream().map(SocietyResponse::from).toList();
    }
}
