package com.vitrina;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.TimeZone;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest
class VitrinaApplicationTests {

	@Test
	void contextLoads() {
	}

	@Test
	void jvmDefaultTimeZoneIsUtc() {
		assertEquals("UTC", TimeZone.getDefault().getID());
	}

}
