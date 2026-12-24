package com.foodrescue.exception;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import com.foodrescue.dto.response.ErrorResponse;

/**
 * One place that turns errors into readable JSON: {"status", "message", "fieldErrors"}.
 * Services throw ResponseStatusException (e.g. 409 for a conflict).
 * 401 and 403 from Spring Security are handled in security/JsonErrorHandlers.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    // 400: a field failed validation. One message per field, e.g. {"quantity": "Quantity must be at least 1"}
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> fields = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(e -> fields.putIfAbsent(e.getField(), e.getDefaultMessage()));
        return ResponseEntity.badRequest()
                .body(new ErrorResponse(400, "Please check the highlighted fields", fields));
    }

    // 400: body is missing, not JSON, or has a value of the wrong kind (e.g. an unknown category)
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadable(HttpMessageNotReadableException ex) {
        return ResponseEntity.badRequest()
                .body(ErrorResponse.of(400, "Request body is missing or not valid JSON"));
    }

    // 415: the request did not say it is JSON
    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ErrorResponse> handleMediaType(HttpMediaTypeNotSupportedException ex) {
        return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE)
                .body(ErrorResponse.of(415, "Send the request body as JSON (Content-Type: application/json)"));
    }

    // 413: the photo is bigger than spring.servlet.multipart.max-file-size
    @ExceptionHandler(org.springframework.web.multipart.MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorResponse> handleTooLarge(
            org.springframework.web.multipart.MaxUploadSizeExceededException ex) {
        return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE)
                .body(ErrorResponse.of(413, "That photo is too large. Please choose one under 5 MB."));
    }

    // 400: a path or query value has the wrong type, e.g. /api/donations/abc
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleBadParameter(MethodArgumentTypeMismatchException ex) {
        return ResponseEntity.badRequest()
                .body(ErrorResponse.of(400, "Invalid value for '" + ex.getName() + "'"));
    }

    // A problem with one field (a wrong password, an unknown email): shown under that field in the app
    @ExceptionHandler(FieldProblemException.class)
    public ResponseEntity<ErrorResponse> handleFieldProblem(FieldProblemException ex) {
        return ResponseEntity.status(ex.getStatus())
                .body(new ErrorResponse(ex.getStatus().value(), ex.getMessage(), Map.of(ex.getField(), ex.getMessage())));
    }

    // Errors thrown on purpose by our services (404 not found, 409 conflict, 403, ...)
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ErrorResponse> handleStatus(ResponseStatusException ex) {
        int status = ex.getStatusCode().value();
        String message = ex.getReason() != null ? ex.getReason() : "Request failed";
        return ResponseEntity.status(status).body(ErrorResponse.of(status, message));
    }

    // 409: the database refused a duplicate, e.g. two sign-ups with the same email at the same moment
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDuplicate(DataIntegrityViolationException ex) {
        log.warn("Data integrity violation: {}", ex.getMostSpecificCause().getMessage());
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(ErrorResponse.of(409, "That value is already in use. Please try something else."));
    }

    // Everything else. Spring's own web errors (unknown URL = 404, wrong method = 405, ...)
    // keep their status with a friendly message; real bugs become a plain 500.
    // The detail is logged on the server and never sent to the app.
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleAny(Exception ex) {
        if (ex instanceof org.springframework.web.ErrorResponse web) {
            int status = web.getStatusCode().value();
            return ResponseEntity.status(status).body(ErrorResponse.of(status, friendly(status)));
        }
        log.error("Unexpected error", ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ErrorResponse.of(500, "Something went wrong on the server. Please try again."));
    }

    private String friendly(int status) {
        return switch (status) {
            case 404 -> "That address does not exist.";
            case 405 -> "That action is not allowed on this address.";
            case 406 -> "The server cannot answer in the format you asked for.";
            default -> "The request could not be completed.";
        };
    }
}
