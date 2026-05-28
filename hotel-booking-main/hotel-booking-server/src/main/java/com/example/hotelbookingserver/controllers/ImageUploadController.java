package com.example.hotelbookingserver.controllers;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;

import com.example.hotelbookingserver.dtos.Response;
import com.example.hotelbookingserver.entities.Hotel;
import com.example.hotelbookingserver.entities.Image;
import com.example.hotelbookingserver.repositories.HotelRepository;
import com.example.hotelbookingserver.services.IStorageService;
import com.example.hotelbookingserver.services.IImageService;

@RestController
@RequestMapping("/images")
@CrossOrigin
public class ImageUploadController {

    @Autowired
    private IStorageService storageService;

    @Autowired
    private IImageService imageService;

    @Autowired 
    private HotelRepository hotelRepository;

    // Upload 1 ảnh → trả về URL

    @PostMapping("/upload")
    public ResponseEntity<String> uploadImage(@RequestParam("file") MultipartFile file) {
        String url = storageService.uploadFile(file);
        return ResponseEntity.ok(url);
    }

    // Upload nhiều ảnh → trả về danh sách URL

    @PostMapping("/upload-multiple")
    public ResponseEntity<List<String>> uploadImages(@RequestParam("files") List<MultipartFile> files) {
        List<String> urls = storageService.uploadMultipleFiles(files);
        return ResponseEntity.ok(urls);
    }

    @PostMapping(value = "/upload-hotel-images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Response> uploadHotelImages(
            @RequestParam("files") List<MultipartFile> files,
            @RequestParam("hotelId") UUID hotelId) {

        Hotel hotel = hotelRepository.findById(hotelId)
                .orElseThrow(() -> new RuntimeException("Hotel not found"));

        List<Image> images = imageService.uploadHotelImages(files, hotel);

        Response response = new Response();
        response.setStatusCode(201);
        response.setMessage("Uploaded " + images.size() + " images successfully");

        return ResponseEntity.ok(response);
    }

    @Value("${file.upload-dir:uploads}")
    private String uploadDir;

    // Endpoint lấy ảnh trực tiếp
    @GetMapping("/{filename:.+}")
    public ResponseEntity<Resource> getImage(@PathVariable String filename) {
        try {
            Path filePath = Paths.get(uploadDir).resolve(filename).normalize();
            Resource resource = new UrlResource(filePath.toUri());

            if (resource.exists()) {
                String contentType = "image/jpeg"; // Mặc định
                if (filename.toLowerCase().endsWith(".png")) contentType = "image/png";
                else if (filename.toLowerCase().endsWith(".gif")) contentType = "image/gif";

                return ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(contentType))
                        .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                        .body(resource);
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }
}
