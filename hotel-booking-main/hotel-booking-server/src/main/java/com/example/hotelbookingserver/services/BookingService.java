package com.example.hotelbookingserver.services;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.hotelbookingserver.dtos.BookingDTO;
import com.example.hotelbookingserver.dtos.Response;
import com.example.hotelbookingserver.entities.Booking;
import com.example.hotelbookingserver.entities.RoomType;
import com.example.hotelbookingserver.entities.User;
import com.example.hotelbookingserver.exception.OurException;
import com.example.hotelbookingserver.repositories.BookingRepository;
import com.example.hotelbookingserver.repositories.RoomTypeRepository;
import com.example.hotelbookingserver.repositories.UserRepository;
import com.example.hotelbookingserver.utils.Utils;
import java.math.BigDecimal;
import java.math.RoundingMode;


@Service
public class BookingService implements IBookingService {

    // Danh sách ngày lễ được nhúng trực tiếp (không cần bảng riêng)
    private static final List<Map<String, Object>> HOLIDAYS = List.of(
        Map.of("name", "Tết Dương Lịch",     "date", LocalDate.of(2026, 1, 1),  "discount", 30.0),
        Map.of("name", "Giải phóng miền Nam", "date", LocalDate.of(2026, 4, 30), "discount", 30.0),
        Map.of("name", "Quốc tế Lao động",   "date", LocalDate.of(2026, 5, 1),  "discount", 30.0),
        Map.of("name", "Quốc khánh",         "date", LocalDate.of(2026, 9, 2),  "discount", 30.0)
    );

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoomTypeRepository roomRepository;

    @Transactional
    public Response saveBooking(UUID roomId, UUID userId, Booking bookingRequest) {

        Response response = new Response();
        try {
            System.out.println("[DEBUG] checkInDate: " + bookingRequest.getCheckInDate());
            System.out.println("[DEBUG] checkOutDate: " + bookingRequest.getCheckOutDate());
            System.out.println("[DEBUG] numGuests: " + bookingRequest.getNumGuests());

            if (bookingRequest.getCheckInDate() == null || bookingRequest.getCheckOutDate() == null) {
                throw new IllegalArgumentException("Check in/out date is required");
            }
            if (bookingRequest.getCheckInDate().toLocalDate().isBefore(LocalDate.now())) {
                throw new IllegalArgumentException("Check in date cannot be in the past");
            }
            if (bookingRequest.getCheckOutDate().isBefore(bookingRequest.getCheckInDate()) || bookingRequest.getCheckOutDate().equals(bookingRequest.getCheckInDate())) {
                throw new IllegalArgumentException("Check out date must come after check in date");
            }
            RoomType roomType = roomRepository.findByIdForUpdate(roomId).orElseThrow(() -> new OurException("Room Not Found"));
            User user = userRepository.findById(userId).orElseThrow(() -> new OurException("User Not Found"));

            // Đếm tổng số phòng đã được đặt (quantity) trong khoảng thời gian
            long bookedQuantity = bookingRepository.countBookedRooms(roomId, bookingRequest.getCheckInDate(), bookingRequest.getCheckOutDate());

            System.out.println("[DEBUG] bookedQuantity: " + bookedQuantity);
            System.out.println("[DEBUG] quantityRoom: " + roomType.getQuantityRoom());
            if (bookedQuantity + (bookingRequest.getQuantity() != null ? bookingRequest.getQuantity() : 1) > roomType.getQuantityRoom()) {
                throw new IllegalArgumentException("⚠️ Phòng này đã được đặt trong khoảng thời gian này. Vui lòng chọn thời gian khác hoặc phòng khác.");
            }


            long hours = java.time.temporal.ChronoUnit.HOURS.between(bookingRequest.getCheckInDate(), bookingRequest.getCheckOutDate());
            if (hours <= 0) hours = 1;
            
            BigDecimal originalPrice = roomType.getPrice().multiply(BigDecimal.valueOf(hours));
            BigDecimal finalPrice = originalPrice;

            // Kiểm tra ngày lễ từ danh sách nhúng sẵn
            LocalDate checkInLocalDate = bookingRequest.getCheckInDate().toLocalDate();
            Map<String, Object> matchedHoliday = HOLIDAYS.stream()
                .filter(h -> h.get("date").equals(checkInLocalDate))
                .findFirst().orElse(null);

            if (matchedHoliday != null) {
                double discount = (Double) matchedHoliday.get("discount");
                String holidayName = (String) matchedHoliday.get("name");
                BigDecimal discountAmount = originalPrice.multiply(BigDecimal.valueOf(discount / 100.0));
                finalPrice = originalPrice.subtract(discountAmount);
                bookingRequest.setHolidayName(holidayName);
                bookingRequest.setHolidayDiscountPercentage(discount);
                System.out.println("[DEBUG] Holiday detected: " + holidayName + ". Applying " + discount + "% discount.");
            }

            bookingRequest.setTotalPrice(finalPrice.setScale(2, RoundingMode.HALF_UP));
            
            bookingRequest.setRoomType(roomType);
            bookingRequest.setUser(user);
            bookingRequest.setHotel(roomType.getHotel());
            if (bookingRequest.getStatus() == null) {
                bookingRequest.setStatus("PENDING"); // Set default status
            }
            
            bookingRepository.save(bookingRequest);

            response.setStatusCode(200);
            response.setMessage("successful");
            response.setBooking(Utils.mapBookingEntityToBookingDTOPlusBookedRooms(bookingRequest, false));


        } catch (OurException e) {
            response.setStatusCode(404);
            response.setMessage(e.getMessage());

        } catch (IllegalArgumentException e) {
            response.setStatusCode(400);
            response.setMessage(e.getMessage());

        } catch (Exception e) {
            response.setStatusCode(500);
            response.setMessage("Error Saving a booking: " + e.getMessage());

        }
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public Response getAllBookings() {
        Response response = new Response();

        try {
            List<Booking> bookingList = bookingRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));

            List<BookingDTO> bookingDTOList = bookingList.stream()
                    .map(booking -> Utils.mapBookingEntityToBookingDTOPlusBookedRooms(booking, true))
                    .collect(Collectors.toList());

            response.setStatusCode(200);
            response.setMessage("successful");
            response.setBookingList(bookingDTOList);

        } catch (OurException e) {
            response.setStatusCode(404);
            response.setMessage(e.getMessage());

        } catch (Exception e) {
            response.setStatusCode(500);
            response.setMessage("Error Getting all bookings: " + e.getMessage());
        }

        return response;
    }

    @Override
    @Transactional
    public Response cancelBooking(UUID bookingId) {

        Response response = new Response();

        try {
            Booking booking = bookingRepository.findById(bookingId).orElseThrow(() -> new OurException("Booking Does Not Exist"));
            
            booking.setStatus("CANCELLED");
            bookingRepository.save(booking);

            response.setStatusCode(200);
            response.setMessage("successful");

        } catch (OurException e) {
            response.setStatusCode(404);
            response.setMessage(e.getMessage());

        } catch (Exception e) {
            response.setStatusCode(500);
            response.setMessage("Error Cancelling a booking: " + e.getMessage());

        }
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public Response checkAvailability(UUID roomTypeId, String checkIn, String checkOut) {
        Response response = new Response();
        try {
            LocalDateTime checkInDate = LocalDateTime.parse(checkIn);
            LocalDateTime checkOutDate = LocalDateTime.parse(checkOut);
            
            java.util.Optional<RoomType> roomTypeOpt = roomRepository.findById(roomTypeId);
            if (roomTypeOpt.isEmpty()) {
                response.setStatusCode(404);
                response.setMessage("ROOM_NOT_FOUND");
                return response;
            }
            
            int totalRooms = roomTypeOpt.get().getQuantityRoom();
            long bookedCount = bookingRepository.countBookedRooms(roomTypeId, checkInDate, checkOutDate);

            boolean isAvailable = bookedCount < totalRooms;
            
            response.setStatusCode(200);
            response.setMessage(isAvailable ? "AVAILABLE" : "BOOKED");
        } catch (Exception e) {
            response.setStatusCode(400);
            response.setMessage("Lỗi kiểm tra phòng: " + e.getMessage());
        }
        return response;
    }

}