package com.vitrina.order.tracking;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientResponseException;

import java.time.Instant;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;

// Runs off the HTTP request thread and after the order transaction has committed.
@Service
public class MetaCapiDispatcher {

    private static final Logger log = LoggerFactory.getLogger(MetaCapiDispatcher.class);

    private final MetaCapiClient client;
    private final MetaCapiSettings settings;
    private final Executor executor;

    public MetaCapiDispatcher(MetaCapiClient client, MetaCapiSettings settings,
                              @Qualifier("metaCapiExecutor") Executor executor) {
        this.client = client;
        this.settings = settings;
        this.executor = executor;
    }

    public CompletableFuture<Void> dispatch(OrderSavedEvent event) {
        return CompletableFuture.runAsync(() -> send(event), executor);
    }

    private void send(OrderSavedEvent event) {
        if (!event.consent() || !settings.enabled() || event.eventId() == null || event.eventId().isBlank()) {
            return;
        }
        try {
            String fbc = event.fbc();
            if (fbc == null && event.fbclid() != null && event.fbclid().length() <= 500) {
                // Documented format when _fbc is missing: fb.1.<creation_time_ms>.<fbclid>
                fbc = "fb.1." + System.currentTimeMillis() + "." + event.fbclid();
            }
            MetaPurchaseEvent purchase = new MetaPurchaseEvent(
                    "Purchase",
                    Instant.now().getEpochSecond(),
                    event.eventId(),
                    "website",
                    event.eventSourceUrl(),
                    MetaCapiNormalizer.sha256(MetaCapiNormalizer.normalizePhone(event.phone())),
                    MetaCapiNormalizer.sha256(MetaCapiNormalizer.normalizeCity(event.city())),
                    blankToNull(event.clientIpAddress()),
                    blankToNull(event.clientUserAgent()),
                    event.fbp(),
                    fbc,
                    event.total(),
                    "MAD",
                    String.valueOf(event.productId()),
                    String.valueOf(event.orderId()));
            client.sendPurchase(purchase);
        } catch (RestClientResponseException e) {
            // Never log tokens, request bodies or customer data.
            log.warn("Meta CAPI returned HTTP {} for order {}", e.getStatusCode().value(), event.orderId());
        } catch (Exception e) {
            log.warn("Meta CAPI request failed for order {}", event.orderId());
        }
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }
}
