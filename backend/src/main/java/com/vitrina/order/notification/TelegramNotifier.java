package com.vitrina.order.notification;

// Interface so tests and local development never call the real Telegram API.
public interface TelegramNotifier {
    void notifyOrder(OrderNotificationEvent event);
}
