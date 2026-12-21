package com.quickcart.quickcart_backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

// Switches on @Async, used to send push notifications without making the
// caller wait.
@Configuration
@EnableAsync
public class AsyncConfig {
}
