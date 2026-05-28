package com.example.hotelbookingserver.services;

import com.example.hotelbookingserver.dtos.Response;
import com.example.hotelbookingserver.dtos.ReviewsDTO;
import com.example.hotelbookingserver.entities.Hotel;
import com.example.hotelbookingserver.entities.Reviews;
import com.example.hotelbookingserver.entities.User;
import com.example.hotelbookingserver.repositories.HotelRepository;
import com.example.hotelbookingserver.repositories.ReviewsRepository;
import com.example.hotelbookingserver.repositories.UserRepository;
import com.example.hotelbookingserver.utils.Utils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class ReviewService implements IReviewService {

    @Autowired
    private ReviewsRepository reviewsRepository;

    @Autowired
    private HotelRepository hotelRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private com.example.hotelbookingserver.repositories.BookingRepository bookingRepository;

    @Override
    @Transactional
    public Response addReview(ReviewsDTO reviewDTO) {
        Response response = new Response();
        try {
            Hotel hotel = hotelRepository.findById(reviewDTO.getHotelId()).orElse(null);
            User user = userRepository.findById(reviewDTO.getUserId()).orElse(null);

            if (hotel == null || user == null) {
                response.setStatusCode(404);
                response.setMessage("Hotel or User not found");
                return response;
            }

            // Check if user has a valid booking
            boolean hasBooking = bookingRepository.existsByUserIdAndHotelIdAndCheckInDateBeforeAndStatusNot(
                    user.getId(), hotel.getId(), LocalDateTime.now(), "CANCELLED");
            
            if (!hasBooking) {
                response.setStatusCode(403);
                response.setMessage("Bạn phải có lịch đặt phòng đã nhận tại khách sạn này mới có thể để lại đánh giá.");
                return response;
            }

            Reviews review = new Reviews();
            review.setRating(reviewDTO.getRating());
            review.setContent(reviewDTO.getContent());
            review.setHotel(hotel);
            review.setUser(user);

            reviewsRepository.save(review);

            response.setStatusCode(200);
            response.setMessage("Review added successfully");
        } catch (Exception e) {
            response.setStatusCode(500);
            response.setMessage("Error: " + e.getMessage());
        }
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public Response getReviewsByHotelId(UUID hotelId) {
        Response response = new Response();
        try {
            List<Reviews> reviews = reviewsRepository.findByHotelId(hotelId);
            List<ReviewsDTO> reviewsDTOList = reviews.stream()
                    .map(Utils::mapReviewsEntityToReviewsDTO)
                    .collect(Collectors.toList());

            response.setStatusCode(200);
            response.setMessage("Get reviews successfully");
            response.setReviewList(reviewsDTOList); // I need to make sure Response class has reviewList
        } catch (Exception e) {
            response.setStatusCode(500);
            response.setMessage("Error: " + e.getMessage());
        }
        return response;
    }

    @Override
    @Transactional
    public Response deleteReview(UUID reviewId) {
        Response response = new Response();
        try {
            reviewsRepository.deleteById(reviewId);
            response.setStatusCode(200);
            response.setMessage("Review deleted successfully");
        } catch (Exception e) {
            response.setStatusCode(500);
            response.setMessage("Error: " + e.getMessage());
        }
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public Response canUserReview(UUID hotelId, UUID userId) {
        Response response = new Response();
        try {
            boolean canReview = bookingRepository.existsByUserIdAndHotelIdAndCheckInDateBeforeAndStatusNot(
                    userId, hotelId, LocalDateTime.now(), "CANCELLED");
            
            response.setStatusCode(200);
            response.setCanReview(canReview); // I need to ensure Response has canReview field
            response.setMessage(canReview ? "User can review" : "User cannot review");
        } catch (Exception e) {
            response.setStatusCode(500);
            response.setMessage("Error: " + e.getMessage());
        }
        return response;
    }
}
