package com.example.hotelbookingserver.services;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.example.hotelbookingserver.entities.Hotel;
import com.example.hotelbookingserver.entities.Image;
import com.example.hotelbookingserver.entities.RoomType;
import com.example.hotelbookingserver.repositories.ImageRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ImageService implements IImageService {

    private final IStorageService storageService;
    private final ImageRepository imageRepository;

    @Override
    public Image uploadHotelImage(MultipartFile file, Hotel hotel) {
        String url = storageService.uploadFile(file);
        Image image = new Image();
        image.setHotel(hotel);
        image.setImageUrl(url);
        return imageRepository.save(image);
    }

    @Override
    public Image uploadRoomTypeImage(MultipartFile file, RoomType roomType) {
        String url = storageService.uploadFile(file);
        Image image = new Image();
        image.setRoomType(roomType);
        image.setImageUrl(url);
        return imageRepository.save(image);
    }

    @Override
    public List<Image> uploadRoomTypeImages(List<MultipartFile> files, RoomType roomType) {
        return files.stream()
                .map(file -> uploadRoomTypeImage(file, roomType))
                .collect(Collectors.toList());
    }

    @Override
    public List<Image> uploadHotelImages(List<MultipartFile> files, Hotel hotel) {
        return files.stream()
                .map(file -> uploadHotelImage(file, hotel))
                .collect(Collectors.toList());
    }
}
