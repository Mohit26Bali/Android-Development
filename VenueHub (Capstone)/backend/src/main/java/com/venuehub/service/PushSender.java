package com.venuehub.service;

import java.time.Duration;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/** Sends a push message through Expo's push service. A failure is logged and never reaches the caller. */
@Component
public class PushSender {

    private static final Logger log = LoggerFactory.getLogger(PushSender.class);

    private final boolean enabled;
    private final String url;
    private final RestClient client;

    public PushSender(@Value("${app.push.enabled:true}") boolean enabled, @Value("${app.push.url}") String url) {
        this.enabled = enabled;
        this.url = url;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(3));
        factory.setReadTimeout(Duration.ofSeconds(5));
        this.client = RestClient.builder().requestFactory(factory).build();
    }

    public void send(List<String> tokens, String title, String body) {
        if (!enabled || tokens.isEmpty()) return;
        try {
            List<Map<String, Object>> messages = tokens.stream()
                    .<Map<String, Object>>map(t -> Map.of("to", t, "title", title, "body", body, "sound", "default"))
                    .toList();
            client.post().uri(url).body(messages).retrieve().toBodilessEntity();
        } catch (Exception e) {
            log.warn("Push notification could not be sent: {}", e.getClass().getSimpleName());
        }
    }
}
