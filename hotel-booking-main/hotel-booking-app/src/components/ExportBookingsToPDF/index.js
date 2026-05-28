import { getHotelByID } from '../../Service/HotelService';

export const exportBookingsToPDF = async (bookings) => {
  if (!bookings || bookings.length === 0) {
    alert('Không có dữ liệu để xuất');
    return;
  }

  // Lấy thông tin chi tiết từng booking (hotelName,...)
  const enrichedBookings = await Promise.all(
    bookings.map(async (b, index) => {
      let hotelName = 'N/A';
      try {
        const response = await getHotelByID(b.hotelId);
        hotelName = response?.hotelList?.[0]?.name || 'N/A';
      } catch (error) {
        console.error(`Error fetching hotel ${b.hotelId}:`, error);
      }

      return {
        stt: index + 1,
        customer: b.user?.name || 'N/A',
        email: b.user?.email || 'N/A',
        phone: b.user?.phoneNumber || 'N/A',
        hotel: hotelName,
        room: b.room?.name || 'N/A',
        checkIn: b.checkInDate || 'N/A',
        checkOut: b.checkOutDate || 'N/A',
        status: b.status || 'N/A',
      };
    })
  );

  const today = new Date().toLocaleDateString('vi-VN');
  const fileName = `danh_sach_dat_phong_${new Date().toISOString().slice(0, 10)}`;



  const confirmedCount = enrichedBookings.filter(b => b.status === 'CONFIRMED' || b.status === 'COMPLETED').length;
  const cancelledCount = enrichedBookings.filter(b => b.status === 'CANCELLED').length;

  const html = `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="UTF-8" />
      <title>${fileName}</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Inter', sans-serif; font-size: 13px; color: #333; padding: 40px; background-color: #f9fafb; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .report-container { max-width: 1100px; margin: 0 auto; background: #fff; padding: 40px; border-radius: 12px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05); }
        .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #f3f4f6; padding-bottom: 24px; margin-bottom: 32px; }
        .header-brand { font-size: 26px; font-weight: 800; color: #1a56db; letter-spacing: -0.5px; margin-bottom: 4px; }
        .header-brand span { color: #f59e0b; }
        .header-contact { font-size: 12px; color: #6b7280; line-height: 1.5; }
        .header-details { text-align: right; font-size: 13px; color: #4b5563; }
        .header-details strong { color: #111827; }
        
        .title-section { text-align: center; margin-bottom: 32px; }
        h1 { font-size: 24px; font-weight: 700; color: #111827; text-transform: uppercase; margin-bottom: 8px; letter-spacing: 0.5px; }
        .subtitle { color: #6b7280; font-size: 14px; font-weight: 500; }
        
        .summary-cards { display: flex; gap: 20px; margin-bottom: 32px; }
        .summary-card { flex: 1; background: #f8fafc; padding: 20px; border-radius: 8px; border-left: 4px solid #1a56db; }
        .summary-card.success { border-left-color: #10b981; }
        .summary-card.danger { border-left-color: #ef4444; }
        .summary-title { font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 600; margin-bottom: 8px; letter-spacing: 0.5px; }
        .summary-value { font-size: 24px; font-weight: 700; color: #0f172a; }
        
        table { width: 100%; border-collapse: separate; border-spacing: 0; }
        thead th { background-color: #1e293b; color: #ffffff; padding: 14px 16px; text-align: left; font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
        thead th:first-child { border-top-left-radius: 8px; border-bottom-left-radius: 8px; }
        thead th:last-child { border-top-right-radius: 8px; border-bottom-right-radius: 8px; }
        
        tbody td { padding: 14px 16px; border-bottom: 1px solid #f1f5f9; color: #334155; font-size: 13px; vertical-align: middle; }
        tbody tr:last-child td { border-bottom: none; }
        tbody tr:hover { background-color: #f8fafc; }
        
        .status { font-weight: 600; text-transform: capitalize; padding: 6px 10px; border-radius: 20px; font-size: 11px; display: inline-flex; align-items: center; justify-content: center; min-width: 80px; }
        .status.confirmed, .status.completed { background-color: #d1fae5; color: #047857; }
        .status.cancelled { background-color: #fee2e2; color: #b91c1c; }
        .status.pending { background-color: #fef3c7; color: #b45309; }
        
        .footer { margin-top: 60px; display: flex; justify-content: space-around; align-items: flex-start; }
        .signature { text-align: center; }
        .signature-title { font-weight: 700; color: #1e293b; margin-bottom: 4px; font-size: 14px; }
        .signature-sub { font-size: 12px; color: #94a3b8; font-style: italic; margin-bottom: 60px; }
        .signature-line { width: 150px; border-top: 1px dashed #cbd5e1; margin: 0 auto; }
        
        @media print {
          body { padding: 0; background-color: #fff; }
          .report-container { box-shadow: none; padding: 0; max-width: 100%; }
          @page { size: A4 landscape; margin: 15mm; }
        }
      </style>
    </head>
    <body>
      <div class="report-container">
        <div class="header">
          <div>
            <div class="header-brand">ANTIGRAVITY <span>HOTEL</span></div>
            <div class="header-contact">123 Nguyễn Văn Linh, Đà Nẵng<br>Email: contact@antigravity.com | Hotline: 1900 1234</div>
          </div>
          <div class="header-details">
            Ngày lập biểu: <strong>${today}</strong><br>
            Mã báo cáo: <strong>RPT-${new Date().getTime().toString().slice(-6)}</strong>
          </div>
        </div>

        <div class="title-section">
          <h1>Báo Cáo Danh Sách Đặt Phòng</h1>
          <div class="subtitle">Thống kê chi tiết các giao dịch đặt phòng trên hệ thống</div>
        </div>

        <div class="summary-cards">
          <div class="summary-card">
            <div class="summary-title">Tổng số đơn</div>
            <div class="summary-value">${enrichedBookings.length}</div>
          </div>
          <div class="summary-card success">
            <div class="summary-title">Đơn thành công</div>
            <div class="summary-value">${confirmedCount}</div>
          </div>
          <div class="summary-card danger">
            <div class="summary-title">Đơn đã hủy</div>
            <div class="summary-value">${cancelledCount}</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th width="5%">STT</th>
              <th width="15%">Khách hàng</th>
              <th width="15%">Email & SĐT</th>
              <th width="15%">Khách sạn</th>
              <th width="15%">Loại phòng</th>
              <th width="10%">Ngày đến</th>
              <th width="10%">Ngày đi</th>
              <th width="10%" style="text-align: center;">Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            ${enrichedBookings.map(b => `
              <tr>
                <td><strong>${b.stt}</strong></td>
                <td><strong>${b.customer}</strong></td>
                <td>
                  <div style="margin-bottom: 4px;">${b.email}</div>
                  <div style="color: #64748b; font-size: 11px;">${b.phone}</div>
                </td>
                <td>${b.hotel}</td>
                <td>${b.room}</td>
                <td>${b.checkIn}</td>
                <td>${b.checkOut}</td>
                <td style="text-align: center;"><span class="status ${b.status?.toLowerCase()}">${b.status}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="footer">
          <div class="signature">
            <div class="signature-title">Người lập biểu</div>
            <div class="signature-sub">(Ký và ghi rõ họ tên)</div>
            <div class="signature-line"></div>
          </div>
          <div class="signature">
            <div class="signature-title">Kế toán trưởng</div>
            <div class="signature-sub">(Ký và ghi rõ họ tên)</div>
            <div class="signature-line"></div>
          </div>
          <div class="signature">
            <div class="signature-title">Giám đốc</div>
            <div class="signature-sub">(Ký, đóng dấu và ghi rõ họ tên)</div>
            <div class="signature-line"></div>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  // Mở cửa sổ in → người dùng chọn "Save as PDF"
  const printWindow = window.open('', '_blank', 'width=1100,height=750');
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  // Đợi tài nguyên load xong rồi mới in
  printWindow.onload = () => {
    printWindow.print();
  };
};