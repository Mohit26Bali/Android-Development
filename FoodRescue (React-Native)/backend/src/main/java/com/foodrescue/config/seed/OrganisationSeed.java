package com.foodrescue.config.seed;

import java.util.List;

import org.springframework.stereotype.Component;

import com.foodrescue.entity.Organisation;
import com.foodrescue.repository.OrganisationRepository;

/** Demo organisations (fictional). Created once, when the table is empty. */
@Component
class OrganisationSeed {

    private final OrganisationRepository organisations;

    OrganisationSeed(OrganisationRepository organisations) {
        this.organisations = organisations;
    }

    void run() {
        if (organisations.count() > 0) {
            return;
        }
        organisations.saveAll(List.of(
                new Organisation("Hope Community Kitchen", "Community kitchen", "Anita Rao", "9000000001"),
                new Organisation("City Food Bank", "Food bank", "Rahul Mehta", "9000000002"),
                new Organisation("Sunrise Shelter", "Shelter", "Meera Nair", "9000000003"),
                new Organisation("Little Hands Children's Home", "Children's home", "Imran Khan", "9000000004"),
                new Organisation("Green Leaf Senior Care", "Elder care", "Sunita Verma", "9000000005")));
    }
}
