package com.example.hotelbookingserver.repositories;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.example.hotelbookingserver.entities.RoomType;
import jakarta.persistence.LockModeType;

@Repository
public interface RoomTypeRepository extends JpaRepository<RoomType, UUID> {

  List<RoomType> findByStatus(String status);

  @Query("SELECT DISTINCT r.name FROM RoomType r")
  List<String> findDistinctRoomTypeNames();

  @Query("""
      SELECT r FROM RoomType r
      WHERE r.name LIKE %:roomType%
        AND (
          SELECT COUNT(bk) FROM Booking bk
          WHERE bk.roomType = r
            AND bk.status NOT IN ('CANCELLED', 'REJECTED')
            AND bk.checkInDate < :checkOutDate
            AND bk.checkOutDate > :checkInDate
        ) < r.quantityRoom
      """)
  List<RoomType> findAvailableRoomsByDatesAndTypes(java.time.LocalDateTime checkInDate, java.time.LocalDateTime checkOutDate, String roomType);

  @Query("""
          SELECT r FROM RoomType r
          WHERE (
            SELECT COUNT(b) FROM Booking b
            WHERE b.roomType = r
              AND b.status NOT IN ('CANCELLED', 'REJECTED')
              AND b.checkInDate < :checkOutDate
              AND b.checkOutDate > :checkInDate
          ) < r.quantityRoom
      """)
  List<RoomType> getAllAvailableRoomsByDate(java.time.LocalDateTime checkInDate, java.time.LocalDateTime checkOutDate);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("SELECT r FROM RoomType r WHERE r.id = :id")
  Optional<RoomType> findByIdForUpdate(@Param("id") UUID id);
}

