package com.example.hotelbookingserver.tasks;

import com.example.hotelbookingserver.entities.Booking;
import com.example.hotelbookingserver.entities.RoomType;
import com.example.hotelbookingserver.repositories.BookingRepository;
import com.example.hotelbookingserver.repositories.RoomTypeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Component
public class BookingScheduler {

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private RoomTypeRepository roomTypeRepository;

    /**
     * Chạy mỗi phút để:
     *  1. Đánh dấu các booking đã quá checkOutDate thành COMPLETED.
     *  2. Quét toàn bộ phòng UNAVAILABLE (kể cả phòng bị cancel hết),
     *     nếu không còn booking active thì tự động cập nhật về AVAILABLE.
     * fixedRate = 60000 ms (1 phút)
     */
    @Scheduled(fixedRate = 60000)
    @Transactional
    public void updateRoomStatusAutomatically() {
        LocalDateTime now = LocalDateTime.now();
        System.out.println("[SCHEDULER] Bắt đầu quét kiểm tra phòng lúc: " + now);

        // ── PASS 1: Đánh dấu các booking hết hạn thành COMPLETED ──────────────
        List<Booking> bookingsToComplete = bookingRepository.findBookingsToComplete(now);
        Set<RoomType> affectedRoomTypes = new HashSet<>();

        for (Booking b : bookingsToComplete) {
            System.out.println("[SCHEDULER] Cập nhật booking COMPLETED: " + b.getId());
            b.setStatus("COMPLETED");
            bookingRepository.save(b);
            if (b.getRoomType() != null) {
                affectedRoomTypes.add(b.getRoomType());
            }
        }

        // ── PASS 2: Quét TOÀN BỘ phòng đang UNAVAILABLE ──────────────────────
        // Xử lý cả trường hợp phòng bị cancel hết nhưng status chưa được reset
        List<RoomType> unavailableRooms = roomTypeRepository.findByStatus("UNAVAILABLE");
        affectedRoomTypes.addAll(unavailableRooms);

        // ── Kiểm tra từng phòng: không còn booking active → AVAILABLE ─────────
        for (RoomType roomType : affectedRoomTypes) {
            List<Booking> activeBookings = bookingRepository.findActiveBookingsByRoomType(roomType.getId());
            if (activeBookings.isEmpty()) {
                System.out.println("[SCHEDULER] Phòng " + roomType.getId()
                        + " không còn booking active -> Cập nhật về AVAILABLE");
                roomType.setStatus("AVAILABLE");
                roomTypeRepository.save(roomType);
            } else {
                System.out.println("[SCHEDULER] Phòng " + roomType.getId()
                        + " vẫn còn " + activeBookings.size() + " booking active -> Giữ UNAVAILABLE");
            }
        }
    }
}
