package com.vitrina.order.tracking;

// Interface so tests can capture events without ever calling the real Meta API.
public interface MetaCapiClient {
    void sendPurchase(MetaPurchaseEvent event);
}
