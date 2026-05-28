package com.example.hotelbookingserver;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class HotelBookingServerApplication {

	public static void main(String[] args) {
		SpringApplication.run(HotelBookingServerApplication.class, args);
	}

}
