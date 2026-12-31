package com.vitrina.order.phone;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MoroccanPhoneTest {

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "0612345678|+212612345678",
            "06 12 34 56 78|+212612345678",
            "06.12.34.56.78|+212612345678",
            "06-12-34-56-78|+212612345678",
            "(06) 12 34 56 78|+212612345678",
            "+212612345678|+212612345678",
            "+212 6 12 34 56 78|+212612345678",
            "+212 0612345678|+212612345678",
            "+212 (0) 6 12 34 56 78|+212612345678",
            "212612345678|+212612345678",
            "2120612345678|+212612345678",
            "00212612345678|+212612345678",
            "002120612345678|+212612345678",
            "0712345678|+212712345678",
            "0512345678|+212512345678",
            "٠٦١٢٣٤٥٦٧٨|+212612345678",
            "٠٦ ١٢ ٣٤ ٥٦ ٧٨|+212612345678",
            "+٢١٢ ٦١٢٣٤٥٦٧٨|+212612345678"
    })
    void acceptedFormats_normalizeToE164(String input, String expected) {
        assertEquals(expected, MoroccanPhone.normalize(input).orElseThrow(), input);
    }

    @Test
    void acceptedFormats_returnExpectedNumbers() {
        assertEquals("+212612345678", MoroccanPhone.normalize("06 12 34 56 78").orElseThrow());
        assertEquals("+212612345678", MoroccanPhone.normalize("+212 (0) 6 12 34 56 78").orElseThrow());
        assertEquals("+212612345678", MoroccanPhone.normalize("002120612345678").orElseThrow());
        assertEquals("+212612345678", MoroccanPhone.normalize("٠٦١٢٣٤٥٦٧٨").orElseThrow());
        assertEquals("+212512345678", MoroccanPhone.normalize("0512345678").orElseThrow());
        assertEquals("+212712345678", MoroccanPhone.normalize("0712345678").orElseThrow());
        assertEquals("212612345678", MoroccanPhone.toCapiDigits("06 12 34 56 78"));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "",
            " ",
            "051234567",
            "06123456789",
            "0812345678",
            "+33123456789",
            "00233123456789",
            "1234567890",
            "061234567a",
            "+212 612 345 678 9",
            "+212 412345678",
            "++212612345678",
            "0612345678 ext",
            "call me",
            "+00212612345678",
            "0021206123456789"
    })
    void rejectedFormats_returnEmpty(String input) {
        assertTrue(MoroccanPhone.normalize(input).isEmpty(), input);
    }

    @Test
    void null_isRejected() {
        assertTrue(MoroccanPhone.normalize(null).isEmpty());
    }

    @Test
    void searchTerm_acceptsFormatsAndPartialDigits() {
        assertEquals("612345678", MoroccanPhone.searchTerm("06 12 34 56 78"));
        assertEquals("212612345678", MoroccanPhone.searchTerm("+212 6 12 34 56 78"));
        assertEquals("212612345678", MoroccanPhone.searchTerm("+2120612345678"));
        assertEquals("212612345678", MoroccanPhone.searchTerm("002120612345678"));
        assertEquals("612", MoroccanPhone.searchTerm("0612"));
        assertEquals("", MoroccanPhone.searchTerm("%"));
        assertEquals("", MoroccanPhone.searchTerm("_"));
    }
}
