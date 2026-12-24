package com.transittrack.config.seed;

import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import com.transittrack.repository.BusRouteRepository;

/** Fills an empty database once. */
@Component
public class DataSeeder implements SmartInitializingSingleton {

    private final BusRouteRepository routes;
    private final TransactionTemplate transaction;
    private final UserSeed userSeed;
    private final RouteSeed routeSeed;
    private final ReportSeed reportSeed;
    private final boolean sampleReports;

    public DataSeeder(BusRouteRepository routes,
                      TransactionTemplate transaction, UserSeed userSeed,
                      RouteSeed routeSeed, ReportSeed reportSeed,
                      @Value("${app.seed.sample-reports}") boolean sampleReports) {
        this.routes = routes;
        this.transaction = transaction;
        this.userSeed = userSeed;
        this.routeSeed = routeSeed;
        this.reportSeed = reportSeed;
        this.sampleReports = sampleReports;
    }

    /** Runs before the server accepts its first request, so nobody can see half-prepared data. */
    @Override
    public void afterSingletonsInstantiated() {
        transaction.executeWithoutResult(status -> prepare());
    }

    private void prepare() {
        userSeed.run();
        if (routes.count() > 0) {
            return;
        }
        routeSeed.run();
        if (sampleReports) {
            reportSeed.run();
        }
    }
}
