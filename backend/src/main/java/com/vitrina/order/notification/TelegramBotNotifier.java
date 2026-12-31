package com.vitrina.order.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.math.BigDecimal;
import java.net.URI;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;

// Telegram Bot API client. The token is in the URL: never log URLs, exception messages or stack traces.
@Component
public class TelegramBotNotifier implements TelegramNotifier {

    private static final Logger log = LoggerFactory.getLogger(TelegramBotNotifier.class);

    private final TelegramSettings settings;
    private final RestClient http;

    @Autowired
    public TelegramBotNotifier(TelegramSettings settings) {
        this(settings, buildClient());
    }

    // Visible for tests.
    TelegramBotNotifier(TelegramSettings settings, RestClient http) {
        this.settings = settings;
        this.http = http;
        log.info("Telegram notifications {}", settings.enabled() ? "enabled" : "disabled");
    }

    private static RestClient buildClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(2));
        factory.setReadTimeout(Duration.ofSeconds(3));
        return RestClient.builder().requestFactory(factory).build();
    }

    @Override
    public void notifyOrder(OrderNotificationEvent event) {
        if (!settings.enabled()) {
            return;
        }
        try {
            send(event);
        } catch (RestClientResponseException first) {
            int status = first.getStatusCode().value();
            if (status >= 500) {
                retry(event, status);
            } else {
                logHttp(event.orderId(), status);
            }
        } catch (RuntimeException first) {
            // Timeout or network failure: one retry, without logging the exception details.
            retry(event, null);
        }
    }

    private void retry(OrderNotificationEvent event, Integer firstStatus) {
        try {
            send(event);
        } catch (RestClientResponseException retry) {
            logHttp(event.orderId(), retry.getStatusCode().value());
        } catch (RuntimeException retry) {
            if (firstStatus != null) {
                logHttp(event.orderId(), firstStatus);
            } else {
                logNoStatus(event.orderId());
            }
        }
    }

    private void send(OrderNotificationEvent event) {
        URI uri = URI.create("https://api.telegram.org/bot" + settings.botToken() + "/sendMessage");
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("chat_id", settings.chatId());
        body.put("text", message(event));
        http.post()
                .uri(uri)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .toBodilessEntity();
    }

    String message(OrderNotificationEvent event) {
        String product = productName(event.productNames());
        String total = formatTotal(event.total());
        StringBuilder text = new StringBuilder();
        text.append("طلب جديد #").append(event.orderId()).append("\n");
        text.append("المنتج: ").append(product).append("\n");
        text.append("الكمية: ").append(event.quantity()).append("\n");
        text.append("المجموع: ").append(total).append(" درهم\n");
        text.append("المدينة: ").append(event.city() == null ? "" : event.city()).append("\n");
        if (event.campaign() != null && !event.campaign().isBlank()) {
            text.append("الحملة: ").append(event.campaign()).append("\n");
        }
        if (event.duplicateOfOrderId() != null) {
            text.append("⚠️ تنبيه: طلب مكرر محتمل من الطلب #")
                    .append(event.duplicateOfOrderId()).append("\n");
        }
        text.append("عرض الطلب: ")
                .append(settings.publicUrl())
                .append("/admin/orders?q=%23")
                .append(event.orderId());
        return text.toString();
    }

    private static String productName(Map<String, String> names) {
        if (names == null || names.isEmpty()) {
            return "";
        }
        String value = names.get("ar");
        if (value == null) {
            value = names.get("fr");
        }
        if (value == null) {
            value = names.get("en");
        }
        if (value == null) {
            value = names.values().iterator().next();
        }
        return value == null ? "" : value;
    }

    private static String formatTotal(BigDecimal total) {
        return total == null ? "0" : total.toPlainString();
    }

    private static void logHttp(Long orderId, int status) {
        log.warn("Telegram notification failed for order {} with HTTP {}", orderId, status);
    }

    private static void logNoStatus(Long orderId) {
        log.warn("Telegram notification failed for order {} without an HTTP response", orderId);
    }
}
