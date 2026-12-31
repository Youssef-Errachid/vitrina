package com.vitrina.order.notification;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

// Empty bot token or chat id silently disables notifications.
@Component
public class TelegramSettings {

    private final String botToken;
    private final String chatId;
    private final String publicUrl;

    public TelegramSettings(
            @Value("${app.telegram.bot-token:}") String botToken,
            @Value("${app.telegram.chat-id:}") String chatId,
            @Value("${app.public-url:http://localhost:8080}") String publicUrl) {
        this.botToken = botToken == null ? "" : botToken.trim();
        this.chatId = chatId == null ? "" : chatId.trim();
        String url = publicUrl == null ? "" : publicUrl.trim();
        if (url.isEmpty()) {
            url = "http://localhost:8080";
        }
        this.publicUrl = url.replaceAll("/+$", "");
    }

    public String botToken() {
        return botToken;
    }

    public String chatId() {
        return chatId;
    }

    public String publicUrl() {
        return publicUrl;
    }

    public boolean enabled() {
        return !botToken.isEmpty() && !chatId.isEmpty();
    }
}
