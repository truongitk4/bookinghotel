package com.example.hotelbookingserver.controllers;

import com.example.hotelbookingserver.configs.VNPayConfig;
import com.example.hotelbookingserver.dtos.Response;
import com.example.hotelbookingserver.entities.Booking;
import com.example.hotelbookingserver.entities.RoomType;
import com.example.hotelbookingserver.repositories.BookingRepository;
import com.example.hotelbookingserver.repositories.RoomTypeRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.UnsupportedEncodingException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.*;

@RestController
@RequestMapping("/bookings/payment")
@CrossOrigin(origins = "http://localhost:3000")
public class BookingPaymentController {

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private RoomTypeRepository roomRepository;

    @GetMapping("/create-payment")
    public ResponseEntity<Map<String, String>> createPayment(
            @RequestParam UUID bookingId,
            @RequestParam double amount,
            HttpServletRequest request) throws UnsupportedEncodingException {

        // Số tiền nhân với 100 theo yêu cầu của VNPay
        long amountInVnd = (long) (amount * 100);

        String vnp_TxnRef = bookingId.toString();
        String vnp_IpAddr = VNPayConfig.getIpAddress(request);
        String vnp_TmnCode = VNPayConfig.vnp_TmnCode;

        Map<String, String> vnp_Params = new HashMap<>();
        vnp_Params.put("vnp_Version", "2.1.0");
        vnp_Params.put("vnp_Command", "pay");
        vnp_Params.put("vnp_TmnCode", vnp_TmnCode);
        vnp_Params.put("vnp_Amount", String.valueOf(amountInVnd));
        vnp_Params.put("vnp_CurrCode", "VND");
        vnp_Params.put("vnp_TxnRef", vnp_TxnRef);
        vnp_Params.put("vnp_OrderInfo", "Thanh toan dat phong khach san: " + vnp_TxnRef);
        vnp_Params.put("vnp_OrderType", "other");
        vnp_Params.put("vnp_Locale", "vn");
        vnp_Params.put("vnp_ReturnUrl", VNPayConfig.vnp_ReturnUrl);
        vnp_Params.put("vnp_IpAddr", vnp_IpAddr);

        Calendar cld = Calendar.getInstance(TimeZone.getTimeZone("Etc/GMT+7"));
        SimpleDateFormat formatter = new SimpleDateFormat("yyyyMMddHHmmss");
        String vnp_CreateDate = formatter.format(cld.getTime());
        vnp_Params.put("vnp_CreateDate", vnp_CreateDate);

        cld.add(Calendar.MINUTE, 15);
        String vnp_ExpireDate = formatter.format(cld.getTime());
        vnp_Params.put("vnp_ExpireDate", vnp_ExpireDate);

        List<String> fieldNames = new ArrayList<>(vnp_Params.keySet());
        Collections.sort(fieldNames);
        StringBuilder hashData = new StringBuilder();
        StringBuilder query = new StringBuilder();
        Iterator<String> itr = fieldNames.iterator();
        while (itr.hasNext()) {
            String fieldName = itr.next();
            String fieldValue = vnp_Params.get(fieldName);
            if ((fieldValue != null) && (fieldValue.length() > 0)) {
                // Build hash data
                hashData.append(fieldName);
                hashData.append('=');
                hashData.append(URLEncoder.encode(fieldValue, StandardCharsets.US_ASCII.toString()));
                // Build query
                query.append(URLEncoder.encode(fieldName, StandardCharsets.US_ASCII.toString()));
                query.append('=');
                query.append(URLEncoder.encode(fieldValue, StandardCharsets.US_ASCII.toString()));
                if (itr.hasNext()) {
                    query.append('&');
                    hashData.append('&');
                }
            }
        }
        String queryUrl = query.toString();
        String vnp_SecureHash = VNPayConfig.hmacSHA512(VNPayConfig.vnp_HashSecret, hashData.toString());
        queryUrl += "&vnp_SecureHash=" + vnp_SecureHash;
        String paymentUrl = VNPayConfig.vnp_PayUrl + "?" + queryUrl;

        Map<String, String> result = new HashMap<>();
        result.put("paymentUrl", paymentUrl);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/verify-payment")
    public ResponseEntity<Response> verifyPayment(@RequestParam Map<String, String> allParams) {
        Response response = new Response();
        try {
            String vnp_SecureHash = allParams.get("vnp_SecureHash");
            if (vnp_SecureHash == null) {
                response.setStatusCode(400);
                response.setMessage("Missing secure hash");
                return ResponseEntity.status(400).body(response);
            }

            // Remove secure hash from params to rebuild the hash data
            Map<String, String> secureParams = new HashMap<>(allParams);
            secureParams.remove("vnp_SecureHash");
            secureParams.remove("vnp_SecureHashType");

            List<String> fieldNames = new ArrayList<>(secureParams.keySet());
            Collections.sort(fieldNames);
            StringBuilder hashData = new StringBuilder();
            Iterator<String> itr = fieldNames.iterator();
            while (itr.hasNext()) {
                String fieldName = itr.next();
                String fieldValue = secureParams.get(fieldName);
                if ((fieldValue != null) && (fieldValue.length() > 0)) {
                    hashData.append(fieldName);
                    hashData.append('=');
                    hashData.append(URLEncoder.encode(fieldValue, StandardCharsets.US_ASCII.toString()));
                    if (itr.hasNext()) {
                        hashData.append('&');
                    }
                }
            }

            String checkSign = VNPayConfig.hmacSHA512(VNPayConfig.vnp_HashSecret, hashData.toString());
            if (checkSign.equalsIgnoreCase(vnp_SecureHash)) {
                String vnp_ResponseCode = allParams.get("vnp_ResponseCode");
                String vnp_TxnRef = allParams.get("vnp_TxnRef");
                
                UUID bookingId = UUID.fromString(vnp_TxnRef);
                Optional<Booking> bookingOpt = bookingRepository.findById(bookingId);

                if (bookingOpt.isPresent()) {
                    Booking booking = bookingOpt.get();
                    if ("00".equals(vnp_ResponseCode)) {
                        booking.setStatus("PAID");
                        bookingRepository.save(booking);

                        response.setStatusCode(200);
                        response.setMessage("successful");
                    } else {
                        // Payment failed, cancel the booking
                        booking.setStatus("CANCELLED");
                        bookingRepository.save(booking);

                        response.setStatusCode(400);
                        response.setMessage("Payment failed with response code: " + vnp_ResponseCode);
                    }
                } else {
                    response.setStatusCode(404);
                    response.setMessage("Booking not found");
                }
            } else {
                response.setStatusCode(400);
                response.setMessage("Invalid signature");
            }
        } catch (Exception e) {
            response.setStatusCode(500);
            response.setMessage("Internal server error: " + e.getMessage());
        }

        return ResponseEntity.status(response.getStatusCode()).body(response);
    }

    @PutMapping("/confirm/{bookingId}")
    public ResponseEntity<Response> confirmPayment(@PathVariable UUID bookingId) {
        Response response = new Response();
        try {
            Optional<Booking> bookingOpt = bookingRepository.findById(bookingId);
            if (bookingOpt.isPresent()) {
                Booking booking = bookingOpt.get();
                booking.setStatus("PAID");
                bookingRepository.save(booking);

                response.setStatusCode(200);
                response.setMessage("successful");
            } else {
                response.setStatusCode(404);
                response.setMessage("Booking not found");
            }
        } catch (Exception e) {
            response.setStatusCode(500);
            response.setMessage("Internal server error: " + e.getMessage());
        }

        return ResponseEntity.status(response.getStatusCode()).body(response);
    }
}
