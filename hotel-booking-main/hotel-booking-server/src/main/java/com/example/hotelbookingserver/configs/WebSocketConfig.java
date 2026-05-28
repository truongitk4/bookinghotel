package com.example.hotelbookingserver.configs;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // endpoint với SockJS (dành cho sockjs-client)
        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns("*")
                .withSockJS();

        // endpoint thô (raw WebSocket) dành cho browser native WebSocket
        registry.addEndpoint("/ws-raw")
                .setAllowedOriginPatterns("*");
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        // prefix cho các destination gửi tới client (topic)
        config.enableSimpleBroker("/topic", "/queue");
        // prefix cho các destination gọi vào @MessageMapping trong Controller
        config.setApplicationDestinationPrefixes("/app");
        // prefix cho các destination user-specific
        config.setUserDestinationPrefix("/user");
    }
}
