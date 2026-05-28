package com.example.hotelbookingserver.services;

import java.util.List;
import org.springframework.web.multipart.MultipartFile;

public interface IStorageService {
    String uploadFile(MultipartFile file);
    List<String> uploadMultipleFiles(List<MultipartFile> files);
}
