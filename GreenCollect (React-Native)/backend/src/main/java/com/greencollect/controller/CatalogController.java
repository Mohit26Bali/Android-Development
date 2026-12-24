package com.greencollect.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.greencollect.dto.response.CategoryResponse;
import com.greencollect.dto.response.SocietyResponse;
import com.greencollect.service.CatalogService;

@RestController
@RequestMapping("/api")
public class CatalogController {

    private final CatalogService catalog;

    public CatalogController(CatalogService catalog) {
        this.catalog = catalog;
    }

    /** Active accepted categories. */
    @GetMapping("/waste-categories")
    public List<CategoryResponse> categories() {
        return catalog.categories();
    }

    /** For the sign-up form. */
    @GetMapping("/societies")
    public List<SocietyResponse> societies() {
        return catalog.societies();
    }
}
