package com.eventhive.exception;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import com.eventhive.dto.response.ErrorResponse;

import tools.jackson.databind.exc.InvalidFormatException;

/** One place that turns errors into readable JSON: {"status", "message", "fieldErrors"}. */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    // 400: one or more fields failed validation
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> fields = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(e -> fields.putIfAbsent(e.getField(), e.getDefaultMessage()));
        return badRequest("Please check the highlighted fields", fields);
    }

    // 400: a business rule about one field, e.g. an event that ends before it starts
    @ExceptionHandler(InvalidFieldException.class)
    public ResponseEntity<ErrorResponse> handleField(InvalidFieldException ex) {
        return badRequest(ex.getMessage(), Map.of(ex.getField(), ex.getMessage()));
    }

    // 400: not JSON at all, or a value of the wrong kind such as an unknown category
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadable(HttpMessageNotReadableException ex) {
        if (ex.getCause() instanceof InvalidFormatException bad && !bad.getPath().isEmpty()) {
            String field = bad.getPath().get(bad.getPath().size() - 1).getPropertyName();
            return badRequest("Please check the highlighted fields", Map.of(field, expected(bad.getTargetType())));
        }
        return badRequest("Request body is missing or not valid JSON", Map.of());
    }

    // 400: a path or query value of the wrong kind, e.g. /api/events/abc or ?category=GONE
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleBadParameter(MethodArgumentTypeMismatchException ex) {
        return badRequest("Invalid value for '" + ex.getName() + "'. " + expected(ex.getRequiredType()), Map.of());
    }

    // Errors our services throw on purpose (404 not found, 409 conflict)
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ErrorResponse> handleStatus(ResponseStatusException ex) {
        int status = ex.getStatusCode().value();
        return ResponseEntity.status(status)
                .body(ErrorResponse.of(status, ex.getReason() != null ? ex.getReason() : "Request failed"));
    }

    // 409: the database refused a duplicate, e.g. the same registration arriving twice at the same moment
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDuplicate(DataIntegrityViolationException ex) {
        log.warn("Data integrity violation: {}", ex.getMostSpecificCause().getMessage());
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(ErrorResponse.of(409, "This was already saved. Please refresh."));
    }

    // Everything else. Spring's own web errors keep their status; real bugs become a plain 500.
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleAny(Exception ex) {
        if (ex instanceof org.springframework.web.ErrorResponse web) {
            int status = web.getStatusCode().value();
            String message = switch (status) {
                case 404 -> "That address does not exist.";
                case 405 -> "That action is not allowed on this address.";
                case 415 -> "Send the request body as JSON (Content-Type: application/json).";
                default -> "The request could not be completed.";
            };
            return ResponseEntity.status(status).body(ErrorResponse.of(status, message));
        }
        log.error("Unexpected error", ex);
        return ResponseEntity.internalServerError()
                .body(ErrorResponse.of(500, "Something went wrong on the server. Please try again."));
    }

    private static ResponseEntity<ErrorResponse> badRequest(String message, Map<String, String> fields) {
        return ResponseEntity.badRequest().body(new ErrorResponse(400, message, fields));
    }

    private static String expected(Class<?> type) {
        if (type != null && type.isEnum()) {
            return "Must be one of " + Arrays.stream(type.getEnumConstants())
                    .map(Object::toString).collect(Collectors.joining(", "));
        }
        return type != null && (Number.class.isAssignableFrom(type) || type.isPrimitive())
                ? "Must be a whole number" : "Has the wrong format";
    }
}
