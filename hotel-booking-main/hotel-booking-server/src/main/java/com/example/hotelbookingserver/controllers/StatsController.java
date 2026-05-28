package com.example.hotelbookingserver.controllers;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.hotelbookingserver.dtos.Response;
import com.example.hotelbookingserver.services.StatsService;
import com.example.hotelbookingserver.services.PdfReportService;
import java.util.Map;

@RestController
@RequestMapping("/stats")
@CrossOrigin
public class StatsController {

    @Autowired
    private StatsService statsService;

    @Autowired
    private PdfReportService pdfReportService;

    @GetMapping("/all")
    public ResponseEntity<Response> getAllStats() {
        Response response = statsService.getStats();
        return ResponseEntity.status(response.getStatusCode()).body(response);
    }

    @GetMapping("/{period}")
    public ResponseEntity<Response> getStatsByPeriod(@PathVariable String period) {
        Response response = statsService.getStatsByPeriod(period);
        return ResponseEntity.status(response.getStatusCode()).body(response);
    }

    @GetMapping("/report/pdf")
    public ResponseEntity<byte[]> downloadReport(@RequestParam(defaultValue = "month") String period) {
        Response response = statsService.getStatsByPeriod(period);
        if (response.getStatusCode() == 200) {
            @SuppressWarnings("unchecked")
            Map<String, Object> data = (Map<String, Object>) response.getData();
            byte[] pdfBytes = pdfReportService.generateStatsPdf(data);
            
            return ResponseEntity.ok()
                    .header("Content-Type", "application/pdf")
                    .header("Content-Disposition", "attachment; filename=report_" + period + ".pdf")
                    .body(pdfBytes);
        }
        return ResponseEntity.badRequest().build();
    }
}
