package com.greencollect.dto.response;

import com.greencollect.entity.WasteCategory;

public record CategoryResponse(Long id, String code, String name, String description, String examples, String handling,
                               String color) {

    public static CategoryResponse from(WasteCategory c) {
        return new CategoryResponse(c.getId(), c.getCode(), c.getName(), c.getDescription(), c.getExamples(),
                c.getHandling(), c.getColor());
    }
}
