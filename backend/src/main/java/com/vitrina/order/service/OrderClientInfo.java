package com.vitrina.order.service;

// Request details needed for rate limiting and the server-side CAPI event; never stored in the DB.
public record OrderClientInfo(
        String clientIp,
        String userAgent,
        String scheme,
        String serverName,
        int serverPort) {
}
