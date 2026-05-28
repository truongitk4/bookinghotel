package com.example.hotelbookingserver.dtos;

import java.time.LocalDateTime;
import java.util.UUID;
import lombok.Data;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ReviewsDTO {
    private UUID id;
    private int rating;
    private String content;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private UUID hotelId;
    private UUID userId;
    private String userName;

    public ReviewsDTO(UUID id, int rating, String content) {
        this.id = id;
        this.rating = rating;
        this.content = content;
    }
}
