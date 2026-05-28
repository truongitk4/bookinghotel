import React from 'react';
import { Card, Typography, Divider } from 'antd';

const { Title, Text } = Typography;

export function QRcode(props) {
    const { price } = props;
    const formattedPrice = price !== undefined ? price.toLocaleString('vi-VN') : '0';

    // Cấu hình thông tin tài khoản ngân hàng nhận tiền
    // Bạn có thể thay đổi Bank ID (ví dụ: VCB, MB, VietinBank, BIDV...), Số tài khoản và Tên tài khoản
    const bankId = "MB"; // Tên viết tắt hoặc BIN của ngân hàng
    const accountNo = "58651912102004"; // Số tài khoản ngân hàng
    const accountName = "HOTEL BOOKING"; // Tên chủ tài khoản
    const description = "Thanh toan dat phong"; // Nội dung chuyển khoản

    // Sử dụng VietQR API để tạo mã QR chuẩn của Ngân hàng nhà nước (hỗ trợ quyét qua app ngân hàng/VNPay)
    const qrUrl = `https://img.vietqr.io/image/${bankId}-${accountNo}-compact2.png?amount=${price}&addInfo=${encodeURIComponent(description)}&accountName=${encodeURIComponent(accountName)}`;

    return (
        <Card className="qr-card" style={{ textAlign: 'center', backgroundColor: '#fff', border: '1px solid #e8e8e8', borderRadius: '8px' }}>
            <Title level={4}>Thanh toán quét mã QR</Title>
            <Divider style={{ margin: '12px 0' }} />
            <div className="qr-container" style={{ margin: '20px 0' }}>
                <img
                    src={qrUrl}
                    alt="QR Code thanh toán ngân hàng"
                    style={{
                        width: '250px',
                        height: 'auto',
                        border: '1px solid #ddd',
                        padding: '10px',
                        backgroundColor: '#fff',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                    }}
                />
            </div>
            <div className="payment-details">
                <p style={{ marginBottom: '8px' }}>
                    <Text strong>Số tiền cần thanh toán:</Text>
                </p>
                <p>
                    <Text type="danger" style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{formattedPrice} VND</Text>
                </p>
                <p style={{ marginTop: '16px' }}>
                    <Text type="secondary" italic>Vui lòng mở ứng dụng Ngân hàng hoặc VNPay để quét mã và hoàn tất thanh toán.</Text>
                </p>
            </div>
        </Card>
    );
}

export default QRcode;