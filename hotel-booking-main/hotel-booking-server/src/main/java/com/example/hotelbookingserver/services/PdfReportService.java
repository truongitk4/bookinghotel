package com.example.hotelbookingserver.services;

import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.Border;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import com.itextpdf.layout.properties.VerticalAlignment;
import com.example.hotelbookingserver.dtos.BookingDTO;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@Service
public class PdfReportService {

    public byte[] generateStatsPdf(Map<String, Object> statsData) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            PdfWriter writer = new PdfWriter(out);
            PdfDocument pdf = new PdfDocument(writer);
            Document document = new Document(pdf);
            document.setMargins(40, 40, 40, 40);
            
            // Formatters
            DecimalFormat currencyFormatter = new DecimalFormat("#,### VND");
            DateTimeFormatter dateFormatter = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
            DateTimeFormatter tFormatter = DateTimeFormatter.ofPattern("dd/MM/yyyy");

            // Brand Colors - Premium Theme
            DeviceRgb primaryColor = new DeviceRgb(15, 23, 42); // Deep Slate (#0f172a)
            DeviceRgb accentColor = new DeviceRgb(245, 158, 11); // Amber/Gold (#f59e0b)
            DeviceRgb darkColor = new DeviceRgb(30, 41, 59);    // Slate 800 (#1e293b)
            DeviceRgb grayText = new DeviceRgb(100, 116, 139);  // Slate 500 (#64748b)
            DeviceRgb lightGray = new DeviceRgb(248, 250, 252); // Slate 50 (#f8fafc)
            DeviceRgb white = new DeviceRgb(255, 255, 255);
            DeviceRgb borderColor = new DeviceRgb(226, 232, 240); // Slate 200
            
            // --- HEADER SECTION ---
            Table headerTable = new Table(UnitValue.createPercentArray(new float[]{1, 1}));
            headerTable.setWidth(UnitValue.createPercentValue(100));
            headerTable.setMarginBottom(30);
            
            Cell companyInfo = new Cell()
                    .add(new Paragraph("ANTIGRAVITY HOTEL")
                        .setFontSize(22).setBold().setFontColor(primaryColor))
                    .add(new Paragraph("123 Nguyen Van Linh, Da Nang\nEmail: contact@antigravity.com | Hotline: 1900 1234")
                        .setFontSize(10).setFontColor(grayText).setMarginTop(2))
                    .setBorder(Border.NO_BORDER)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE);
                    
            Cell reportInfo = new Cell()
                    .add(new Paragraph("Ngay lap: " + LocalDateTime.now().format(dateFormatter))
                        .setFontSize(10).setTextAlignment(TextAlignment.RIGHT).setFontColor(grayText))
                    .add(new Paragraph("Ma bao cao: RPT-" + System.currentTimeMillis() % 1000000)
                        .setFontSize(10).setTextAlignment(TextAlignment.RIGHT).setFontColor(grayText).setMarginTop(2))
                    .setBorder(Border.NO_BORDER)
                    .setVerticalAlignment(VerticalAlignment.MIDDLE);
                    
            headerTable.addCell(companyInfo);
            headerTable.addCell(reportInfo);
            document.add(headerTable);
            
            // --- TITLE SECTION ---
            String period = (String) statsData.get("period");
            document.add(new Paragraph("BAO CAO DOANH THU & HOAT DONG")
                    .setTextAlignment(TextAlignment.CENTER)
                    .setFontSize(20)
                    .setBold()
                    .setFontColor(primaryColor)
                    .setMarginBottom(5));
            
            document.add(new Paragraph("Ky bao cao: " + (period != null ? period.toUpperCase() : "TAT CA"))
                    .setTextAlignment(TextAlignment.CENTER)
                    .setFontSize(11)
                    .setBold()
                    .setFontColor(accentColor)
                    .setMarginBottom(30));

            // --- SUMMARY SECTION ---
            Table summaryOuterTable = new Table(1);
            summaryOuterTable.setWidth(UnitValue.createPercentValue(100));
            summaryOuterTable.setMarginBottom(30);
            
            Table summaryTable = new Table(UnitValue.createPercentArray(new float[]{1, 1, 1, 1}));
            summaryTable.setWidth(UnitValue.createPercentValue(100));
            
            Object revObj = statsData.get("totalRevenue");
            BigDecimal revenue = BigDecimal.ZERO;
            if (revObj instanceof Number) {
                revenue = new BigDecimal(((Number) revObj).doubleValue());
            }

            Cell cell1 = createSummaryCell("Tong don dat", String.valueOf(statsData.get("totalBookings")), lightGray, primaryColor, borderColor);
            Cell cell2 = createSummaryCell("Tong doanh thu", currencyFormatter.format(revenue), new DeviceRgb(254, 252, 232), accentColor, new DeviceRgb(254, 240, 138));
            Cell cell3 = createSummaryCell("Khach hang", String.valueOf(statsData.get("totalCustomers")), lightGray, primaryColor, borderColor);
            Cell cell4 = createSummaryCell("Nguoi o", String.valueOf(statsData.get("totalGuests")), lightGray, primaryColor, borderColor);
            
            summaryTable.addCell(cell1);
            summaryTable.addCell(cell2);
            summaryTable.addCell(cell3);
            summaryTable.addCell(cell4);
            
            summaryOuterTable.addCell(new Cell().add(summaryTable).setBorder(Border.NO_BORDER));
            document.add(summaryOuterTable);

            // --- DETAILS SECTION ---
            document.add(new Paragraph("CHI TIET GIAO DICH:")
                    .setFontSize(12).setBold().setFontColor(primaryColor).setMarginBottom(10));
                    
            float[] columnWidths = {1, 3, 3, 2, 2.5f};
            Table table = new Table(UnitValue.createPercentArray(columnWidths));
            table.setWidth(UnitValue.createPercentValue(100));

            // Table Header
            String[] headers = {"STT", "Khach hang", "Phong", "Ngay dat", "Tong tien"};
            for (String header : headers) {
                Cell headerCell = new Cell().add(new Paragraph(header).setBold().setFontColor(white).setFontSize(10))
                        .setBackgroundColor(primaryColor)
                        .setTextAlignment(TextAlignment.CENTER)
                        .setPaddingTop(10).setPaddingBottom(10)
                        .setBorder(Border.NO_BORDER)
                        .setBorderBottom(new SolidBorder(accentColor, 2)); // Gold accent under header
                table.addHeaderCell(headerCell);
            }

            // Table Body
            List<BookingDTO> bookings = (List<BookingDTO>) statsData.get("bookings");
            
            int stt = 1;
            boolean alternate = false;
            if (bookings != null) {
                for (BookingDTO booking : bookings) {
                    DeviceRgb bgColor = alternate ? lightGray : white;
                    
                    table.addCell(createBodyCell(String.valueOf(stt++), TextAlignment.CENTER, bgColor, borderColor, true));
                    table.addCell(createBodyCell(booking.getUser() != null ? booking.getUser().getName() : "N/A", TextAlignment.LEFT, bgColor, borderColor, true));
                    table.addCell(createBodyCell(booking.getRoom() != null ? booking.getRoom().getName() : "N/A", TextAlignment.LEFT, bgColor, borderColor, false));
                    table.addCell(createBodyCell(booking.getCreatedAt() != null ? booking.getCreatedAt().format(tFormatter) : "N/A", TextAlignment.CENTER, bgColor, borderColor, false));
                    
                    String priceStr = booking.getTotalPrice() != null ? currencyFormatter.format(booking.getTotalPrice()) : "0 VND";
                    table.addCell(createBodyCell(priceStr, TextAlignment.RIGHT, bgColor, borderColor, true));
                    
                    alternate = !alternate;
                }
            }

            document.add(table);
            
            // --- FOOTER SIGNATURE ---
            Table signatureTable = new Table(UnitValue.createPercentArray(new float[]{1, 1, 1}));
            signatureTable.setWidth(UnitValue.createPercentValue(100));
            signatureTable.setMarginTop(50);
            
            signatureTable.addCell(createSignatureCell("Nguoi lap bieu", "(Ky va ghi ro ho ten)", grayText));
            signatureTable.addCell(createSignatureCell("Ke toan truong", "(Ky va ghi ro ho ten)", grayText));
            signatureTable.addCell(createSignatureCell("Giam doc", "(Ky, dong dau va ghi ro ho ten)", grayText));
                    
            document.add(signatureTable);
            
            document.close();
        } catch (Exception e) {
            e.printStackTrace();
        }
        return out.toByteArray();
    }
    
    private Cell createSummaryCell(String title, String value, DeviceRgb bgColor, DeviceRgb valueColor, DeviceRgb borderColor) {
        return new Cell().add(new Paragraph(title).setFontSize(10).setFontColor(new DeviceRgb(100, 116, 139)).setMarginBottom(4).setBold())
                .add(new Paragraph(value).setFontSize(16).setBold().setFontColor(valueColor))
                .setBackgroundColor(bgColor)
                .setBorder(new SolidBorder(new DeviceRgb(255, 255, 255), 2))
                .setBorderTop(new SolidBorder(borderColor, 3)) // Accent border top
                .setPadding(15)
                .setTextAlignment(TextAlignment.CENTER);
    }
    
    private Cell createBodyCell(String content, TextAlignment alignment, DeviceRgb bgColor, DeviceRgb borderColor, boolean bold) {
        Paragraph p = new Paragraph(content).setFontSize(10).setFontColor(new DeviceRgb(30, 41, 59));
        if (bold) p.setBold();
        return new Cell().add(p)
                .setTextAlignment(alignment)
                .setBackgroundColor(bgColor)
                .setPaddingTop(8).setPaddingBottom(8).setPaddingLeft(6).setPaddingRight(6)
                .setVerticalAlignment(VerticalAlignment.MIDDLE)
                .setBorder(Border.NO_BORDER)
                .setBorderBottom(new SolidBorder(borderColor, 1));
    }
    
    private Cell createSignatureCell(String title, String subTitle, DeviceRgb subColor) {
        return new Cell().add(new Paragraph(title).setBold().setFontSize(11).setTextAlignment(TextAlignment.CENTER))
                .add(new Paragraph(subTitle).setFontSize(9).setItalic().setFontColor(subColor).setTextAlignment(TextAlignment.CENTER))
                .setBorder(Border.NO_BORDER);
    }
}
