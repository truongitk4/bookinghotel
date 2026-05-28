package com.example.hotelbookingserver.repositories;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.hotelbookingserver.entities.Amenity;
import com.example.hotelbookingserver.entities.RoomType;

public interface AmenityRepository extends JpaRepository<Amenity, UUID> {

    List<Amenity> findByRoomType(RoomType roomType);
    
    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("DELETE FROM Amenity a WHERE a.roomType.id = :roomId")
    void deleteByRoomTypeId(UUID roomId);
}
