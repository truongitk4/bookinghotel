package com.example.hotelbookingserver.services;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.example.hotelbookingserver.dtos.Response;
import com.example.hotelbookingserver.dtos.RoomTypeDTO;

public interface IRoomTypeService {
        Response addNewRoom(RoomTypeDTO dto);

        List<String> getAllRoomTypeNames();

        Response getAllRoomTypes();

        Response deleteRoom(UUID roomId);

        Response updateRoom(RoomTypeDTO dto, UUID roomId);

        Response getRoomById(UUID roomId);

        Response getAvailableRoomsByDataAndType(java.time.LocalDateTime checkInDate, java.time.LocalDateTime checkOutDate, String roomType);

        Response getAllAvailableRoomsByDate(java.time.LocalDateTime checkInDate, java.time.LocalDateTime checkOutDate);
}

