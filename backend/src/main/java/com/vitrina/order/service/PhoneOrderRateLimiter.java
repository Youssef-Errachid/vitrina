package com.vitrina.order.service;

// Limits how many orders one normalized phone number can send.
public interface PhoneOrderRateLimiter {

    // Returns false when the phone number has reached the limit.
    boolean tryAcquire(String phoneKey);
}
