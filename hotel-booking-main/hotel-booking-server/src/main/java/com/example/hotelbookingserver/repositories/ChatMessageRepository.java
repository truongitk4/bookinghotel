package com.example.hotelbookingserver.repositories;

import com.example.hotelbookingserver.entities.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, UUID> {
    
    @Query("SELECT m FROM ChatMessage m WHERE " +
           "(m.senderId = :id1 AND m.recipientId = :id2) OR " +
           "(m.senderId = :id2 AND m.recipientId = :id1) " +
           "ORDER BY m.timestamp ASC")
    List<ChatMessage> findChatHistory(@Param("id1") UUID id1, @Param("id2") UUID id2);

    @Query("SELECT m FROM ChatMessage m WHERE m.timestamp IN (" +
           "  SELECT MAX(m2.timestamp) FROM ChatMessage m2 WHERE m2.senderId = :userId OR m2.recipientId = :userId " +
           "  GROUP BY CASE WHEN m2.senderId = :userId THEN m2.recipientId ELSE m2.senderId END" +
           ") ORDER BY m.timestamp DESC")
    List<ChatMessage> findRecentChats(@Param("userId") UUID userId);
}
