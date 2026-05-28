package com.example.hotelbookingserver.services;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.example.hotelbookingserver.dtos.Response;
import com.example.hotelbookingserver.dtos.StatsDTO;
import com.example.hotelbookingserver.entities.Booking;
import com.example.hotelbookingserver.repositories.BookingRepository;
import com.example.hotelbookingserver.repositories.UserRepository;

@Service
public class StatsService {

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private UserRepository userRepository;

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public Response getStats() {
        Response response = new Response();
        try {
            StatsDTO stats = new StatsDTO();
            
            List<Booking> allBookings = bookingRepository.findAll();
            stats.setTotalBookings(allBookings.size());
            
            BigDecimal revenue = allBookings.stream()
                .filter(b -> b.getStatus() != null && !"CANCELLED".equalsIgnoreCase(b.getStatus()))
                .map(b -> b.getTotalPrice() != null ? b.getTotalPrice() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
            stats.setTotalRevenue(revenue);
            
            stats.setTotalUsers(userRepository.count());
            
            LocalDateTime lastMonth = LocalDateTime.now().minusDays(30);
            stats.setNewUsers(userRepository.findAll().stream()
                .filter(u -> u.getCreatedAt() != null && u.getCreatedAt().isAfter(lastMonth))
                .count());

            long totalGuests = allBookings.stream()
                .filter(b -> b.getStatus() != null && !"CANCELLED".equalsIgnoreCase(b.getStatus()))
                .mapToLong(b -> b.getNumGuests() != null ? b.getNumGuests() : 0)
                .sum();
            stats.setTotalGuests(totalGuests);

            // Group revenue by month
            Map<String, BigDecimal> monthlyRevenue = allBookings.stream()
                .filter(b -> b.getStatus() != null && !"CANCELLED".equalsIgnoreCase(b.getStatus()))
                .collect(Collectors.groupingBy(
                    b -> {
                        java.time.LocalDate date = (b.getCheckInDate() != null) ? b.getCheckInDate().toLocalDate() : java.time.LocalDate.now();
                        return date.getMonth().toString() + " " + date.getYear();
                    },
                    Collectors.reducing(BigDecimal.ZERO, 
                        b -> b.getTotalPrice() != null ? b.getTotalPrice() : BigDecimal.ZERO, 
                        BigDecimal::add)
                ));
            stats.setRevenueByMonth(monthlyRevenue);


            response.setStatusCode(200);
            response.setMessage("successful");
            response.setStats(stats);
            
        } catch (Exception e) {
            response.setStatusCode(500);
            response.setMessage("Error fetching stats: " + e.getMessage());
        }
        return response;
    }

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public Response getStatsByPeriod(String period) {
        Response response = new Response();
        try {
            LocalDateTime start;
            LocalDateTime now = LocalDateTime.now();
            java.time.LocalDate today = java.time.LocalDate.now();
            
            switch (period.toLowerCase()) {
                case "day":
                    start = now.minusDays(1);
                    break;
                case "week":
                    start = now.minusWeeks(1);
                    break;
                case "year":
                    start = now.minusYears(1);
                    break;
                case "month":
                default:
                    start = today.withDayOfMonth(1).atStartOfDay();
                    break;
            }

            List<Booking> bookings = bookingRepository.findAll().stream()
                .filter(b -> b.getCreatedAt() != null && b.getCreatedAt().isAfter(start))
                .collect(Collectors.toList());

            BigDecimal revenue = bookings.stream()
                .filter(b -> b.getStatus() != null && !"CANCELLED".equalsIgnoreCase(b.getStatus()))
                .map(b -> b.getTotalPrice() != null ? b.getTotalPrice() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

            long customerCount = bookings.stream()
                .map(b -> b.getUser() != null ? b.getUser().getId() : null)
                .filter(java.util.Objects::nonNull)
                .distinct()
                .count();

            long totalGuests = bookings.stream()
                .filter(b -> b.getStatus() != null && !"CANCELLED".equalsIgnoreCase(b.getStatus()))
                .mapToLong(b -> b.getNumGuests() != null ? b.getNumGuests() : 0)
                .sum();

            // Map to DTOs for frontend display and PDF report
            List<com.example.hotelbookingserver.dtos.BookingDTO> bookingDTOs = bookings.stream()
                .map(b -> com.example.hotelbookingserver.utils.Utils.mapBookingEntityToBookingDTOPlusBookedRooms(b, true))
                .collect(Collectors.toList());

            Map<String, Object> data = new java.util.HashMap<>();
            data.put("period", period);
            data.put("startDate", start);
            data.put("bookings", bookingDTOs); // Use DTOs instead of entities
            data.put("totalBookings", bookings.size());
            data.put("totalRevenue", revenue);
            data.put("totalCustomers", customerCount);
            data.put("totalGuests", totalGuests);

            StatsDTO stats = new StatsDTO();
            stats.setTotalBookings(bookings.size());
            stats.setTotalRevenue(revenue);
            stats.setTotalUsers(customerCount);
            stats.setTotalGuests(totalGuests);

            response.setStatusCode(200);
            response.setMessage("successful");
            response.setStats(stats); 
            response.setBookingList(bookingDTOs); 
            response.setData(data); 
            
        } catch (Exception e) {
            response.setStatusCode(500);
            response.setMessage("Error: " + e.getMessage());
        }
        return response;
    }
}
