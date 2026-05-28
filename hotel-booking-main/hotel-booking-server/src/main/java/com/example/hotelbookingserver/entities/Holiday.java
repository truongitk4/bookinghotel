package com.example.hotelbookingserver.entities;

import lombok.Data;

import java.time.LocalDate;

/**
 * DTO/POJO đơn giản cho ngày lễ — KHÔNG còn là @Entity.
 * Thông tin ngày lễ nay được lưu trực tiếp vào bảng bookings
 * (cột holiday_name, holiday_discount_percentage).
 * Class này chỉ giữ lại để tránh compile error nếu còn tham chiếu cũ.
 */
@Data
public class Holiday {
    private String name;
    private LocalDate holidayDate;
    private Double discountPercentage = 30.0;
}
