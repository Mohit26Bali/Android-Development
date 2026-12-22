package com.queueease;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling // powers the daily slot generator and the live-queue simulator
public class QueueEaseApplication {
    public static void main(String[] args) {
        SpringApplication.run(QueueEaseApplication.class, args);
    }
}
