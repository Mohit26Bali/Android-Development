package com.greencollect.config.seed;

import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import com.greencollect.repository.WasteCategoryRepository;

/** Fills an empty database once, before the server accepts its first request. */
@Component
public class DataSeeder implements SmartInitializingSingleton {

    private final WasteCategoryRepository categories;
    private final TransactionTemplate transaction;
    private final CategorySeed categorySeed;
    private final PeopleSeed peopleSeed;
    private final PickupSeed pickupSeed;

    public DataSeeder(WasteCategoryRepository categories, TransactionTemplate transaction, CategorySeed categorySeed,
                      PeopleSeed peopleSeed, PickupSeed pickupSeed) {
        this.categories = categories;
        this.transaction = transaction;
        this.categorySeed = categorySeed;
        this.peopleSeed = peopleSeed;
        this.pickupSeed = pickupSeed;
    }

    @Override
    public void afterSingletonsInstantiated() {
        transaction.executeWithoutResult(status -> {
            if (categories.count() == 0) {
                categorySeed.run();
                peopleSeed.run();
                pickupSeed.run();
            }
        });
    }
}
