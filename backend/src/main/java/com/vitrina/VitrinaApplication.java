package com.vitrina;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.util.TimeZone;

@SpringBootApplication
public class VitrinaApplication {

	static {
		// UTC everywhere: Morocco permanently returned to GMT+0 on 2026-09-20, which older JDK tzdb builds miss.
		TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
	}

	public static void main(String[] args) {
		SpringApplication.run(VitrinaApplication.class, args);
	}

}
