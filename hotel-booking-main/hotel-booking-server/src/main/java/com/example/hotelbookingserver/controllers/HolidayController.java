package com.example.hotelbookingserver.controllers;

import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Controller trả danh sách ngày lễ được nhúng sẵn trong code.
 * Không còn dùng bảng holidays riêng nữa — thông tin ngày lễ được
 * lưu trực tiếp vào cột holiday_name / holiday_discount_percentage
 * của bảng bookings tại thời điểm đặt phòng.
 */
@RestController
@RequestMapping("/holidays")
@CrossOrigin(origins = "*")
public class HolidayController {

    /** Danh sách ngày lễ dùng chung (đồng bộ với BookingService.HOLIDAYS). */
    private static final List<Map<String, Object>> HOLIDAYS = List.of(
        Map.of("name", "Tết Dương Lịch",     "holidayDate", LocalDate.of(2026, 1, 1).toString(),  "discountPercentage", 30.0),
        Map.of("name", "Giải phóng miền Nam", "holidayDate", LocalDate.of(2026, 4, 30).toString(), "discountPercentage", 30.0),
        Map.of("name", "Quốc tế Lao động",   "holidayDate", LocalDate.of(2026, 5, 1).toString(),  "discountPercentage", 30.0),
        Map.of("name", "Quốc khánh",         "holidayDate", LocalDate.of(2026, 9, 2).toString(),  "discountPercentage", 30.0)
    );

    @GetMapping
    public List<Map<String, Object>> getAllHolidays() {
        return HOLIDAYS;
    }
}
