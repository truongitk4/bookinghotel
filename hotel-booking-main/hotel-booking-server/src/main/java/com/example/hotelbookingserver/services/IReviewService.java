package com.example.hotelbookingserver.services;

import com.example.hotelbookingserver.dtos.Response;
import com.example.hotelbookingserver.dtos.ReviewsDTO;
import java.util.UUID;

public interface IReviewService {
    Response addReview(ReviewsDTO reviewDTO);
    Response getReviewsByHotelId(UUID hotelId);
    Response deleteReview(UUID reviewId);
    Response canUserReview(UUID hotelId, UUID userId);
}
