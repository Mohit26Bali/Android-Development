package com.foodrescue.dto.response;

import com.foodrescue.entity.Organisation;

/** Public view of an organisation: no contact name or phone. */
public record OrganisationResponse(Long id, String name, String organisationType) {

    public static OrganisationResponse from(Organisation o) {
        return new OrganisationResponse(o.getId(), o.getName(), o.getOrganisationType());
    }
}
