package com.vitrina.order.service;

// Limits how many orders one client can send (cahier: "rate limiting on orders").
public interface OrderRateLimiter {

    // Returns false when the client has reached the limit.
    boolean tryAcquire(String clientKey);
}
