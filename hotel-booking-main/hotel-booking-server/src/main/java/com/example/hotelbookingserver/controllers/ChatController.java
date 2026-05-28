package com.example.hotelbookingserver.controllers;

import com.example.hotelbookingserver.entities.ChatMessage;
import com.example.hotelbookingserver.repositories.ChatMessageRepository;
import com.example.hotelbookingserver.services.AIService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Controller
@CrossOrigin(origins = "*")
public class ChatController {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Autowired
    private ChatMessageRepository chatMessageRepository;

    @Autowired
    private AIService aiService;

    private static final UUID AI_BOT_ID = UUID.fromString("00000000-0000-0000-0000-000000000000");

    @MessageMapping("/chat.sendMessage")
    public void sendMessage(@Payload ChatMessage chatMessage) {
        if (chatMessage.getSenderId() == null) {
            System.err.println("[CHAT-ERROR] Từ chối tin nhắn không có senderId");
            return;
        }
        System.out.println("[CHAT] Gửi tin: " + chatMessage.getSenderId() + " -> " + chatMessage.getRecipientId());
        ChatMessage savedMsg = chatMessageRepository.save(chatMessage);
        
        // Gửi cho người nhận (Private)
        String recipientTopic = "/queue/user." + chatMessage.getRecipientId();
        messagingTemplate.convertAndSend(recipientTopic, savedMsg);
        
        // Gửi ngược lại cho người gửi (Sync)
        String senderTopic = "/queue/user." + chatMessage.getSenderId();
        messagingTemplate.convertAndSend(senderTopic, savedMsg);
        
        System.out.println("[CHAT] Đã gửi tới các topic: " + recipientTopic + " và " + senderTopic);

        // Xử lý nếu gửi cho AI
        if (chatMessage.getRecipientId().equals(AI_BOT_ID)) {
            System.out.println("[AI-DEBUG] Nhận tin nhắn cho AI: " + chatMessage.getContent());
            new Thread(() -> {
                try {
                    Thread.sleep(1000);
                    
                    System.out.println("[AI-DEBUG] Đang gọi AIService...");
                    String aiResponseText = aiService.generateResponse(chatMessage.getContent());
                    System.out.println("[AI-DEBUG] AI phản hồi: " + (aiResponseText.length() > 50 ? aiResponseText.substring(0, 50) + "..." : aiResponseText));
                    
                    ChatMessage aiMsg = new ChatMessage();
                    aiMsg.setSenderId(AI_BOT_ID);
                    aiMsg.setRecipientId(chatMessage.getSenderId());
                    aiMsg.setContent(aiResponseText);
                    aiMsg.setTimestamp(java.time.LocalDateTime.now());
                    
                    // Gửi qua WebSocket trước để khách hàng nhận được ngay
                    messagingTemplate.convertAndSend("/queue/user." + chatMessage.getSenderId(), aiMsg);
                    System.out.println("[AI-DEBUG] Đã gửi phản hồi qua WebSocket tới: " + chatMessage.getSenderId());

                    // Sau đó mới lưu vào DB
                    try {
                        chatMessageRepository.save(aiMsg);
                    } catch (Exception e) {
                        System.err.println("[AI-ERROR] Không thể lưu tin nhắn AI vào DB (có thể do ràng buộc FK): " + e.getMessage());
                    }
                } catch (Exception e) {
                    System.err.println("[AI-ERROR] Lỗi trong luồng xử lý AI:");
                    e.printStackTrace();
                }
            }).start();
        }
    }

    @MessageMapping("/chat.typing")
    public void sendTypingStatus(@Payload java.util.Map<String, String> payload) {
        String senderId = payload.get("senderId");
        String recipientId = payload.get("recipientId");
        boolean isTyping = Boolean.parseBoolean(payload.get("isTyping"));
        
        java.util.Map<String, Object> status = new java.util.HashMap<>();
        status.put("senderId", senderId);
        status.put("isTyping", isTyping);
        status.put("type", "TYPING");

        messagingTemplate.convertAndSend("/queue/user." + recipientId, status);
    }

    @GetMapping("/api/chat/history/{userId}/{contactId}")
    @ResponseBody
    public List<ChatMessage> getChatHistory(@PathVariable String userId, @PathVariable String contactId) {
        try {
            UUID uId = UUID.fromString(userId);
            UUID cId = UUID.fromString(contactId);
            
            // Lấy lịch sử
            List<ChatMessage> history = chatMessageRepository.findChatHistory(uId, cId);
            
            // Đánh dấu các tin nhắn gửi tới userId là đã đọc
            List<ChatMessage> unreadMessages = history.stream()
                .filter(m -> m.getRecipientId().equals(uId) && !m.isRead())
                .toList();
            
            if (!unreadMessages.isEmpty()) {
                unreadMessages.forEach(m -> m.setRead(true));
                chatMessageRepository.saveAll(unreadMessages);
            }
            
            return history;
        } catch (Exception e) {
            System.err.println("[CHAT-ERROR] Lỗi khi lấy lịch sử: " + e.getMessage());
            e.printStackTrace();
            return java.util.Collections.emptyList();
        }
    }

    @GetMapping("/api/chat/conversations/{userId}")
    @ResponseBody
    public List<ChatMessage> getRecentConversations(@PathVariable String userId) {
        return chatMessageRepository.findRecentChats(UUID.fromString(userId));
    }

    @GetMapping("/api/ai/models")
    @ResponseBody
    public Object listAvailableModels() {
        return aiService.getModelList();
    }
}
