package com.quickcart.quickcart_backend.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// Talks to Groq's chat API (it follows the same format as OpenAI's).
// The API key is read from the GROQ_API_KEY environment variable. It is never
// written in the code or in application.properties.
@Component
public class GroqClient {

    private static final Logger log = LoggerFactory.getLogger(GroqClient.class);

    private final RestClient restClient;
    private final String apiKey;
    private final String model;
    private final String url;

    public GroqClient(
            @Value("${app.chat.groq-api-key:}") String apiKey,
            @Value("${app.chat.model:openai/gpt-oss-20b}") String model,
            @Value("${app.chat.groq-url:https://api.groq.com/openai/v1/chat/completions}")
            String url) {

        this.apiKey = apiKey;
        this.model = model;
        this.url = url;

        // Do not wait forever for the model
        SimpleClientHttpRequestFactory factory =
                new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5000);
        factory.setReadTimeout(30000);
        this.restClient = RestClient.builder().requestFactory(factory).build();
    }

    // Sends the conversation (and optionally the tools the model may ask for)
    // and returns the model's reply message: {"role":"assistant","content":...,
    // "tool_calls":[...]}.
    public Map<?, ?> complete(
            List<Map<String, Object>> messages,
            List<Map<String, Object>> tools) {

        if (apiKey.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "The assistant is not set up yet");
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
            Map<?, ?> response = restClient.post()
                    .uri(url)
                    .header("Authorization", "Bearer " + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(Map.class);

            if (response != null
                    && response.get("choices") instanceof List<?> choices
                    && !choices.isEmpty()
                    && choices.get(0) instanceof Map<?, ?> choice
                    && choice.get("message") instanceof Map<?, ?> message) {
                return message;
            }

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "The assistant sent an answer we could not read");

        } catch (RestClientResponseException e) {
            // Only the status is logged, never the key or the question
            log.warn("Groq answered HTTP {}", e.getStatusCode().value());

            if (e.getStatusCode().value() == 429) {
                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "The assistant is busy right now. Please try again in a minute.");
            }
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "The assistant is not available right now");

        } catch (ResponseStatusException e) {
            throw e;

        } catch (Exception e) {
            log.warn("Groq call failed: {}", e.getClass().getSimpleName());
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "The assistant is not available right now");
        }
    }
}
