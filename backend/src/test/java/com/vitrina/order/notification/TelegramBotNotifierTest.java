package com.vitrina.order.notification;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.net.SocketTimeoutException;
import java.util.Map;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class TelegramBotNotifierTest {

    private static final String URL = "https://api.telegram.org/bot123:secret/sendMessage";

    private OrderNotificationEvent event() {
        return new OrderNotificationEvent(
                77L,
                Map.of("ar", "حذاء", "fr", "Basket", "en", "Runner"),
                2,
                new BigDecimal("398.00"),
                "الرباط",
                "spring",
                70L);
    }

    private TelegramBotNotifier notifier(TelegramSettings settings, MockRestServiceServer[] server) {
        RestClient.Builder builder = RestClient.builder();
        server[0] = MockRestServiceServer.bindTo(builder).build();
        return new TelegramBotNotifier(settings, builder.build());
    }

    @Test
    void disabledWithoutConfig_neverCallsTelegram() {
        MockRestServiceServer[] server = new MockRestServiceServer[1];
        TelegramBotNotifier notifier = notifier(new TelegramSettings("", "", "https://shop.example"), server);
        notifier.notifyOrder(event());
        server[0].verify();
    }

    @Test
    void sendsArabicPlainTextWithLinkAndNoCustomerPii() {
        MockRestServiceServer[] server = new MockRestServiceServer[1];
        TelegramBotNotifier notifier = notifier(
                new TelegramSettings("123:secret", "-1001", "https://shop.example/"), server);
        server[0].expect(requestTo(URL))
                .andExpect(method(HttpMethod.POST))
                .andExpect(jsonPath("$.chat_id").value("-1001"))
                .andExpect(jsonPath("$.parse_mode").doesNotExist())
                .andExpect(jsonPath("$.text").value(containsString("طلب جديد #77")))
                .andExpect(jsonPath("$.text").value(containsString("المنتج: حذاء")))
                .andExpect(jsonPath("$.text").value(containsString("الكمية: 2")))
                .andExpect(jsonPath("$.text").value(containsString("المجموع: 398.00")))
                .andExpect(jsonPath("$.text").value(containsString("المدينة: الرباط")))
                .andExpect(jsonPath("$.text").value(containsString("الحملة: spring")))
                .andExpect(jsonPath("$.text").value(containsString("#70")))
                .andExpect(jsonPath("$.text").value(containsString("https://shop.example/admin/orders?q=%2377")))
                .andExpect(jsonPath("$.text").value(not(containsString("Sara"))))
                .andRespond(withSuccess("{\"ok\":true}", MediaType.APPLICATION_JSON));

        notifier.notifyOrder(event());
        server[0].verify();
    }

    @Test
    void retriesOnceOn5xx_thenSucceeds() {
        MockRestServiceServer[] server = new MockRestServiceServer[1];
        TelegramBotNotifier notifier = notifier(new TelegramSettings("123:secret", "-1001", "https://shop.example"), server);
        server[0].expect(requestTo(URL)).andRespond(withStatus(HttpStatus.INTERNAL_SERVER_ERROR));
        server[0].expect(requestTo(URL)).andRespond(withSuccess("{\"ok\":true}", MediaType.APPLICATION_JSON));

        notifier.notifyOrder(event());
        server[0].verify();
    }

    @Test
    void retriesOnceOnTimeout_thenSucceeds() {
        MockRestServiceServer[] server = new MockRestServiceServer[1];
        TelegramBotNotifier notifier = notifier(new TelegramSettings("123:secret", "-1001", "https://shop.example"), server);
        server[0].expect(requestTo(URL)).andRespond(withException(new SocketTimeoutException("timed out")));
        server[0].expect(requestTo(URL)).andRespond(withSuccess("{\"ok\":true}", MediaType.APPLICATION_JSON));

        notifier.notifyOrder(event());
        server[0].verify();
    }

    @Test
    void doesNotRetryOn4xx() {
        MockRestServiceServer[] server = new MockRestServiceServer[1];
        TelegramBotNotifier notifier = notifier(new TelegramSettings("123:secret", "-1001", "https://shop.example"), server);
        server[0].expect(requestTo(URL)).andRespond(withStatus(HttpStatus.BAD_REQUEST));

        notifier.notifyOrder(event());
        server[0].verify();
    }

    @Test
    void messageOmitsCampaignAndDuplicateWhenAbsent() {
        TelegramSettings settings = new TelegramSettings("123:secret", "-1001", "https://shop.example");
        TelegramBotNotifier notifier = new TelegramBotNotifier(settings, RestClient.create());
        String text = notifier.message(new OrderNotificationEvent(
                1L, Map.of("fr", "Basket"), 1, new BigDecimal("199.00"), "Rabat", null, null));
        org.junit.jupiter.api.Assertions.assertFalse(text.contains("الحملة"));
        org.junit.jupiter.api.Assertions.assertFalse(text.contains("مكرر"));
        org.junit.jupiter.api.Assertions.assertTrue(text.contains("https://shop.example/admin/orders?q=%231"));
    }
}
