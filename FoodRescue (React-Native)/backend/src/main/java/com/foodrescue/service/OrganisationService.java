package com.foodrescue.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.foodrescue.dto.response.OrganisationResponse;
import com.foodrescue.repository.OrganisationRepository;

@Service
public class OrganisationService {

    private final OrganisationRepository organisations;

    public OrganisationService(OrganisationRepository organisations) {
        this.organisations = organisations;
    }

    /** Active organisations by name, for the sign-up picker. */
    @Transactional(readOnly = true)
    public List<OrganisationResponse> listActive() {
        return organisations.findByActiveTrueOrderByNameAsc().stream()
                .map(OrganisationResponse::from)
                .toList();
    }
}
