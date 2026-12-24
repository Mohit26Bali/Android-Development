package com.greencollect.dto.response;

import com.greencollect.entity.Society;

public record SocietyResponse(Long id, String name, String address, String area, int homes) {

    public static SocietyResponse from(Society s) {
        return s == null ? null : new SocietyResponse(s.getId(), s.getName(), s.getAddress(), s.getArea(), s.getHomes());
    }
}
