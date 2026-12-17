package com.splitmate.splitmate.exception;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.stream.Collectors;

// Turns errors from any controller into {"error": "message"}
@RestControllerAdvice
public class GlobalExceptionHandler {

    // A rule in ExpenseRequest failed (@Valid)
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidation(
            MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(error -> error.getDefaultMessage())
                .collect(Collectors.joining(", "));

        return error(HttpStatus.BAD_REQUEST, message);
    }

    // Errors our services throw: 400 and 404
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleStatus(
            ResponseStatusException ex) {
        return error(ex.getStatusCode(), ex.getReason());
    }

    // The request could not be read: a wrong date format, or letters for an id
    @ExceptionHandler({HttpMessageNotReadableException.class,
            MethodArgumentTypeMismatchException.class})
    public ResponseEntity<Map<String, String>> handleBadJson(
            Exception ex) {
        return error(HttpStatus.BAD_REQUEST, "Invalid request data");
    }

    // Two requests saved the same unique value (such as an email) at once
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleDuplicate(
            DataIntegrityViolationException ex) {
        return error(HttpStatus.CONFLICT, "That already exists");
    }

    // Anything we did not handle above
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleOther(Exception ex) {
        // Spring's own errors (wrong address, wrong method) keep their status
        if (ex instanceof ErrorResponse known) {
            return error(known.getStatusCode(), "Request not allowed");
        }
        ex.printStackTrace(); // the details stay in the backend terminal
        return error(HttpStatus.INTERNAL_SERVER_ERROR,
                "Something went wrong. Please try again.");
    }

    private ResponseEntity<Map<String, String>> error(
            org.springframework.http.HttpStatusCode status, String message) {
        return ResponseEntity.status(status).body(Map.of("error", message));
    }
}
