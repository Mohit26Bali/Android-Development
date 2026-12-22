package com.queueease.dto;

/** Live state of a provider's walk-in line today. */
public record QueueStatusResponse(Long providerId, String providerName, int nowServing, int lastIssued,
                                  int waiting, int waitMinutes, int perCustomerMinutes) {
}
