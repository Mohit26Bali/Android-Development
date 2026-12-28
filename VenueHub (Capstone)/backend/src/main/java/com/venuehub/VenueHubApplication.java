package com.venuehub;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class VenueHubApplication {

    public static void main(String[] args) {
        SpringApplication.run(VenueHubApplication.class, args);
    }
}
