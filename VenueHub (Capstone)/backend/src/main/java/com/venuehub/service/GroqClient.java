package com.venuehub.service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

/**
 * Talks to Groq's chat API (it follows the same format as OpenAI's), for the assistant.
 *
 * The key is read from app.chat.groq-api-key, which comes from the GROQ_API_KEY environment variable or from the
 * git-ignored backend/config/application.properties. It is never in the code, never logged and never sent to the app. Only
 * the HTTP status of a failure is logged, never the question, the answer or the key.
 *
 * Linked to: ChatService (the only caller).
 */
@Component
public class GroqClient {

    private static final Logger log = LoggerFactory.getLogger(GroqClient.class);

    private final RestClient client;
    private final String apiKey;
    private final String model;
    private final String url;

    public GroqClient(@Value("${app.chat.groq-api-key:}") String apiKey,
                      @Value("${app.chat.model:openai/gpt-oss-20b}") String model,
                      @Value("${app.chat.groq-url:https://api.groq.com/openai/v1/chat/completions}") String url) {
        this.apiKey = apiKey;
        this.model = model;
        this.url = url;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5000);
        factory.setReadTimeout(30000); // do not wait forever for the model
        this.client = RestClient.builder().requestFactory(factory).build();
    }

    public boolean isConfigured() {
        return !apiKey.isBlank();
    }

    /** Sends the conversation (and the tools the model may ask for) and returns the reply message: role, content, tool_calls. */
    public Map<?, ?> complete(List<Map<String, Object>> messages, List<Map<String, Object>> tools) {
        if (!isConfigured()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "The assistant is not set up yet.");
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", model);
        body.put("temperature", 0.2);
        body.put("messages", messages);
        if (tools != null && !tools.isEmpty()) {
            body.put("tools", tools);
            body.put("tool_choice", "auto");
        }
        try {
            return send(body, true);
        } catch (RestClientResponseException e) {
            log.warn("The assistant's model answered with HTTP {} ({})", e.getStatusCode().value(), errorCode(e));
            if ("tool_use_failed".equals(errorCode(e))) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "I could not work that out. Please try asking in a different way.");
            }
            if (e.getStatusCode().value() == 429) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "The assistant is busy. Please try again in a moment.");
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The assistant is not available right now.");
        } catch (RestClientException e) {
            log.warn("The assistant's model could not be reached: {}", e.getClass().getSimpleName());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The assistant is not available right now.");
        }
    }

    // One call; on the free tier's rate limit (429) it waits the few seconds the service asks for and tries once more.
    private Map<?, ?> send(Map<String, Object> body, boolean mayRetry) {
        try {
            Map<?, ?> response = client.post().uri(url).header("Authorization", "Bearer " + apiKey)
                    .contentType(MediaType.APPLICATION_JSON).body(body).retrieve().body(Map.class);
            if (response != null && response.get("choices") instanceof List<?> choices && !choices.isEmpty()
                    && choices.get(0) instanceof Map<?, ?> choice && choice.get("message") instanceof Map<?, ?> message) {
                return message;
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The assistant sent an answer we could not read.");
        } catch (RestClientResponseException e) {
            // The model sometimes writes a tool call Groq cannot use (HTTP 400 tool_use_failed). Asking again almost always works.
            if (mayRetry && e.getStatusCode().value() == 400 && "tool_use_failed".equals(errorCode(e))) return send(body, false);
            if (mayRetry && e.getStatusCode().value() == 429) {
                int wait = 2;
                try {
                    wait = Integer.parseInt(String.valueOf(e.getResponseHeaders() == null ? "2" : e.getResponseHeaders().getFirst("retry-after")).trim());
                } catch (NumberFormatException ignored) {
                    // not a number: use the default wait
                }
                if (wait <= 8) {
                    try {
                        Thread.sleep(Math.max(1, wait) * 1000L);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                    }
                    return send(body, false);
                }
            }
            throw e;
        }
    }

    // The error's short code from Groq's JSON (for example "tool_use_failed"), never the question, the answer or the key.
    private static String errorCode(RestClientResponseException e) {
        String body = e.getResponseBodyAsString();
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("\"code\"\\s*:\\s*\"([a-z_]{3,40})\"").matcher(body == null ? "" : body);
        return m.find() ? m.group(1) : "no code";
    }
}
