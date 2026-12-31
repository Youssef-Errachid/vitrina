package com.vitrina.order.tracking;

import com.vitrina.order.phone.MoroccanPhone;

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
        return MoroccanPhone.toCapiDigits(phone);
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
