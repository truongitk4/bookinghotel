package com.example.hotelbookingserver.services;

import com.example.hotelbookingserver.entities.Hotel;
import com.example.hotelbookingserver.repositories.HotelRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import jakarta.annotation.PostConstruct;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AIService {

    @Value("${google.gemini.api.key:}")
    private String apiKey;

    @Value("${google.gemini.model:gemini-1.5-flash}")
    private String modelName;

    private static final String GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models/";

    @Autowired
    private HotelRepository hotelRepository;

    private final RestTemplate restTemplate = new RestTemplate();

    @PostConstruct
    public void listModels() {
        if (apiKey == null || apiKey.trim().isEmpty()) return;
        try {
            System.out.println("[AI-DEBUG] Đang dò tìm danh sách Model hợp lệ cho API Key của bạn...");
            String url = "https://generativelanguage.googleapis.com/v1beta/models?key=" + apiKey.trim();
            Map<String, Object> response = restTemplate.getForObject(url, Map.class);
            if (response != null && response.containsKey("models")) {
                List<Map<String, Object>> models = (List<Map<String, Object>>) response.get("models");
                System.out.println("[AI-DEBUG] CÁC MODEL BẠN CÓ THỂ DÙNG:");
                models.forEach(m -> System.out.println("   - " + m.get("name")));
            }
        } catch (Exception e) {
            System.err.println("[AI-DEBUG] LỖI khi dò tìm Model: " + e.getMessage());
            System.err.println("[AI-DEBUG] -> Điều này chứng tỏ API Key của bạn bị sai hoặc chưa bật Generative Language API.");
        }
    }

    public String generateResponse(String userMessage) {
        String cleanApiKey = (apiKey != null) ? apiKey.trim() : "";

        if (cleanApiKey.isEmpty()) {
            return "LỖI: Chưa có API Key trong application.properties.";
        }

        String context = "";
        try {
            List<Hotel> hotels = hotelRepository.findAll();
            context = hotels.stream()
                    .limit(5)
                    .map(h -> String.format("- %s (%s): %s", h.getName(), h.getAddress(), h.getDescription()))
                    .collect(Collectors.joining("\n"));
        } catch (Exception e) {
            System.err.println("Lỗi đọc DB: " + e.getMessage());
            context = "Không thể truy cập danh sách khách sạn lúc này.";
        }

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            // ✅ Cấu trúc JSON đúng
            Map<String, Object> textPart = new HashMap<>();
            textPart.put("text", "Bạn là trợ lý ảo của HotelBooking.com. Dữ liệu hệ thống:\n"
                    + context + "\n\nCâu hỏi khách hàng: " + userMessage);

            Map<String, Object> content = new HashMap<>();
            content.put("role", "user");
            content.put("parts", List.of(textPart));

            Map<String, Object> requestBody = new HashMap<>();
            requestBody.put("contents", List.of(content));

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

            String finalModelName = modelName.trim();
            if (!finalModelName.startsWith("models/")) {
                finalModelName = "models/" + finalModelName;
            }

            String fullUrl = "https://generativelanguage.googleapis.com/v1beta/" + finalModelName + ":generateContent?key=" + cleanApiKey;
            System.out.println("[AI] Đang gọi: " + fullUrl.replace(cleanApiKey, "xxx-KEY-xxx"));

            Map<String, Object> response = restTemplate.postForObject(fullUrl, entity, Map.class);

            if (response != null && response.containsKey("candidates")) {
                List<Map<String, Object>> candidates = (List<Map<String, Object>>) response.get("candidates");
                if (!candidates.isEmpty()) {
                    Map<String, Object> candidate = candidates.get(0);
                    Map<String, Object> resContent = (Map<String, Object>) candidate.get("content");
                    List<Map<String, Object>> resParts = (List<Map<String, Object>>) resContent.get("parts");
                    return (String) resParts.get(0).get("text");
                }
            }
        } catch (org.springframework.web.client.HttpClientErrorException.TooManyRequests e) {
            System.err.println("Lỗi AI (Hết Quota): " + e.getMessage());
            return "Trợ lý AI đang tạm nghỉ do hết lượt yêu cầu miễn phí (Quota). Vui lòng thử lại sau 1 phút!";
        } catch (Exception e) {
            System.err.println("Lỗi AI: " + e.getMessage());
            return "AI đang bận (Lỗi: " + e.getMessage() + ")";
        }

        return "AI không phản hồi đúng định dạng.";
    }

    public Object getModelList() {
        if (apiKey == null || apiKey.trim().isEmpty()) return "LỖI: Chưa có API Key.";
        try {
            String url = "https://generativelanguage.googleapis.com/v1beta/models?key=" + apiKey.trim();
            return restTemplate.getForObject(url, Map.class);
        } catch (Exception e) {
            return "Lỗi khi lấy danh sách: " + e.getMessage();
        }
    }
}