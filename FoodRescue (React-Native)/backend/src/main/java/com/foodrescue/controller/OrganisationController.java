package com.foodrescue.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.foodrescue.dto.response.OrganisationResponse;
import com.foodrescue.service.OrganisationService;

@RestController
@RequestMapping("/api/organisations")
public class OrganisationController {

    private final OrganisationService organisations;

    public OrganisationController(OrganisationService organisations) {
        this.organisations = organisations;
    }

    /** Public: the sign-up screen needs it before the user has an account. */
    @GetMapping
    public List<OrganisationResponse> list() {
        return organisations.listActive();
    }
}
