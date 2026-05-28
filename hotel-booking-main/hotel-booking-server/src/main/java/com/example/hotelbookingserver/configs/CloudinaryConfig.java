package com.example.hotelbookingserver.configs;

import java.util.HashMap;
import java.util.Map;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.cloudinary.Cloudinary;

@Configuration
public class CloudinaryConfig {

    @org.springframework.beans.factory.annotation.Value("${cloudinary.cloud_name}")
    private String cloudName;

    @org.springframework.beans.factory.annotation.Value("${cloudinary.api_key}")
    private String apiKey;

    @org.springframework.beans.factory.annotation.Value("${cloudinary.api_secret}")
    private String apiSecret;

    @Bean
    public Cloudinary getCloudinary() {
        Map<String, Object> config = new HashMap<>();
        config.put("cloud_name", cloudName);
        config.put("api_key", apiKey);
        config.put("api_secret", apiSecret);
        config.put("secure", true);
        return new Cloudinary(config);
    }
}
