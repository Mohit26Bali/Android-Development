package com.campusconnect.dto.response;

import com.campusconnect.entity.ItemCategory;

/** question: what a claimant is asked when the finder did not write a question. */
public record CategoryResponse(ItemCategory code, String name, boolean sensitive, String question) {

    public static CategoryResponse from(ItemCategory c) {
        return new CategoryResponse(c, c.label(), c.sensitive(), c.question());
    }
}
