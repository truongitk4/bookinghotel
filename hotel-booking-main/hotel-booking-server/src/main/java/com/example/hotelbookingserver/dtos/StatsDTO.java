package com.example.hotelbookingserver.dtos;

import java.math.BigDecimal;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonInclude;

import lombok.Data;

@Data
@JsonInclude(JsonInclude.Include.NON_NULL)
public class StatsDTO {
    private long totalBookings;
    private BigDecimal totalRevenue;
    private long totalUsers;
    private long newUsers;
    private long totalGuests;
    private Map<String, BigDecimal> revenueByMonth;
}
