package com.vitrina.order.tracking;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.text.Normalizer;
import java.util.HexFormat;
import java.util.Locale;

// Customer information normalization before SHA-256 hashing (Meta CAPI requirements).
final class MetaCapiNormalizer {

    private MetaCapiNormalizer() {
    }

    // Digits with country code; Moroccan 05/06/07 local numbers become 212...
    static String normalizePhone(String phone) {
        if (phone == null) {
            return "";
        }
        String digits = phone.replaceAll("[^0-9]", "");
        if (digits.startsWith("00")) {
            digits = digits.substring(2);
        }
        if (digits.length() == 10
                && (digits.startsWith("05") || digits.startsWith("06") || digits.startsWith("07"))) {
            digits = "212" + digits.substring(1);
        }
        return digits;
    }

    // Lowercase, no accents, punctuation or spaces.
    static String normalizeCity(String city) {
        if (city == null) {
            return "";
        }
        return Normalizer.normalize(city, Normalizer.Form.NFKD)
                .replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[\\p{P}\\p{S}\\s]+", "");
    }

    static String sha256(String value) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
