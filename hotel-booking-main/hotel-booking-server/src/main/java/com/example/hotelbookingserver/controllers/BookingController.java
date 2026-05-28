package com.example.hotelbookingserver.controllers;

import java.time.LocalDateTime;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.hotelbookingserver.dtos.Response;
import com.example.hotelbookingserver.entities.Booking;
import com.example.hotelbookingserver.repositories.BookingRepository;
import com.example.hotelbookingserver.repositories.RoomTypeRepository;
import com.example.hotelbookingserver.services.IBookingService;

@RestController

@RequestMapping("/bookings")
@CrossOrigin(origins = "http://localhost:3000")
public class BookingController {

    @Autowired
    private IBookingService bookingService;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private RoomTypeRepository roomTypeRepository;

    @PostMapping("/book-room/{roomId}/{userId}")
    public ResponseEntity<Response> saveBookings(@PathVariable UUID roomId,
            @PathVariable UUID userId,
            @RequestBody Booking bookingRequest) {

        Response response = bookingService.saveBooking(roomId, userId, bookingRequest);
        return ResponseEntity.status(response.getStatusCode()).body(response);
    }

    @GetMapping("/all")
    public ResponseEntity<Response> getAllBookings() {
        Response response = bookingService.getAllBookings();
        return ResponseEntity.status(response.getStatusCode()).body(response);
    }

    @PutMapping("/cancel/{bookingId}")
    public ResponseEntity<Response> cancelBooking(@PathVariable UUID bookingId) {
        Response response = bookingService.cancelBooking(bookingId);
        return ResponseEntity.status(response.getStatusCode()).body(response);
    }

    /**
     * Kiểm tra xem một loại phòng có còn trống trong khoảng thời gian không.
     */
    @GetMapping("/check-availability")
    public ResponseEntity<Response> checkAvailability(
            @RequestParam UUID roomTypeId,
            @RequestParam String checkIn,
            @RequestParam String checkOut) {

        Response response = bookingService.checkAvailability(roomTypeId, checkIn, checkOut);
        return ResponseEntity.status(response.getStatusCode()).body(response);
    }

    @GetMapping("/status/{bookingId}")
    public ResponseEntity<java.util.Map<String, String>> getBookingStatus(@PathVariable UUID bookingId) {
        java.util.Map<String, String> response = new java.util.HashMap<>();
        bookingRepository.findById(bookingId).ifPresentOrElse(
                booking -> response.put("status", booking.getStatus()),
                () -> response.put("status", "NOT_FOUND"));
        return ResponseEntity.ok(response);
    }
}
