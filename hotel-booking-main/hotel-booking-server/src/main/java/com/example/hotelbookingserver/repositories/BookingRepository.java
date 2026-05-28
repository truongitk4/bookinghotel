package com.example.hotelbookingserver.repositories;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.example.hotelbookingserver.entities.Booking;
import jakarta.persistence.LockModeType;

@Repository
public interface BookingRepository extends JpaRepository<Booking, UUID> {

    @Query("SELECT COALESCE(SUM(b.quantity),0) FROM Booking b WHERE b.roomType.id = :roomTypeId " +
           "AND b.status NOT IN ('CANCELLED', 'REJECTED') " +
           "AND b.checkInDate < :checkOutDate AND b.checkOutDate > :checkInDate")
    long countBookedRooms(@Param("roomTypeId") UUID roomTypeId,
                          @Param("checkInDate") LocalDateTime checkInDate,
                          @Param("checkOutDate") LocalDateTime checkOutDate);


    @Query("SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END FROM Booking b WHERE b.roomType.id = :roomTypeId " +
           "AND b.status <> 'CANCELLED' " +
           "AND b.checkInDate < :checkOutDate AND b.checkOutDate > :checkInDate")
    boolean isRoomBooked(@Param("roomTypeId") UUID roomTypeId, 
                         @Param("checkInDate") LocalDateTime checkInDate, 
                         @Param("checkOutDate") LocalDateTime checkOutDate);
    @Query("SELECT b FROM Booking b WHERE b.roomType.id = :roomTypeId AND b.status NOT IN ('CANCELLED', 'COMPLETED')")
    List<Booking> findActiveBookingsByRoomType(@Param("roomTypeId") UUID roomTypeId);

    boolean existsByUserIdAndHotelIdAndCheckInDateBeforeAndStatusNot(UUID userId, UUID hotelId, LocalDateTime checkInDate, String status);
    // New method to check if a user has any non-cancelled booking
    boolean existsByUserIdAndStatusNot(UUID userId, String status);
    
    // ✅ Kiểm tra xung đột thời gian đặt phòng: 2 users khác nhau không thể đặt cùng phòng trong cùng khoảng thời gian
    @Query("SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END FROM Booking b " +
           "WHERE b.roomType.id = :roomTypeId " +
           "AND b.status NOT IN ('CANCELLED', 'REJECTED') " +
           "AND b.checkInDate < :checkOutDate AND b.checkOutDate > :checkInDate")
    boolean hasConflictingBooking(@Param("roomTypeId") UUID roomTypeId,
                                   @Param("checkInDate") LocalDateTime checkInDate,
                                   @Param("checkOutDate") LocalDateTime checkOutDate);

    @Query("SELECT b FROM Booking b WHERE b.checkOutDate <= :now AND b.status NOT IN ('CANCELLED', 'COMPLETED', 'REJECTED')")
    List<Booking> findBookingsToComplete(@Param("now") LocalDateTime now);
}
