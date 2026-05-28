package com.example.hotelbookingserver.controllers;

import com.example.hotelbookingserver.dtos.Response;
import com.example.hotelbookingserver.dtos.ReviewsDTO;
import com.example.hotelbookingserver.services.IReviewService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/reviews")
public class ReviewController {

    @Autowired
    private IReviewService reviewService;

    @PostMapping("/add")
    @PreAuthorize("hasAuthority('customer') or hasAuthority('ADMIN')")
    public ResponseEntity<Response> addReview(@RequestBody ReviewsDTO reviewDTO) {
        Response response = reviewService.addReview(reviewDTO);
        return ResponseEntity.status(response.getStatusCode()).body(response);
    }

    @GetMapping("/hotel/{hotelId}")
    public ResponseEntity<Response> getReviewsByHotel(@PathVariable UUID hotelId) {
        Response response = reviewService.getReviewsByHotelId(hotelId);
        return ResponseEntity.status(response.getStatusCode()).body(response);
    }

    @DeleteMapping("/delete/{reviewId}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<Response> deleteReview(@PathVariable UUID reviewId) {
        Response response = reviewService.deleteReview(reviewId);
        return ResponseEntity.status(response.getStatusCode()).body(response);
    }

    @GetMapping("/can-review/{hotelId}/{userId}")
    public ResponseEntity<Response> canUserReview(@PathVariable UUID hotelId, @PathVariable UUID userId) {
        Response response = reviewService.canUserReview(hotelId, userId);
        return ResponseEntity.status(response.getStatusCode()).body(response);
    }
}
