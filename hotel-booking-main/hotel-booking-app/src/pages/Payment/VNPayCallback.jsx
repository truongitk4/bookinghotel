import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Result, Button, Spin } from 'antd';

export function VNPayCallback() {
    const location = useLocation();
    const navigate = useNavigate();
    const [status, setStatus] = useState('loading'); // 'loading', 'success', 'error'
    const [messageText, setMessageText] = useState('Đang xác thực giao dịch...');

    useEffect(() => {
        const verify = async () => {
            try {
                const searchParams = new URLSearchParams(location.search);
                // Gửi toàn bộ query parameters từ VNPay về backend để xác thực
                const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:8089';
                const response = await fetch(`${apiUrl}/bookings/payment/verify-payment?${searchParams.toString()}`);
                const data = await response.json();

                if (response.ok && data.statusCode === 200) {
                    setStatus('success');
                    setMessageText('Phòng của bạn đã được đặt và thanh toán thành công!');
                } else {
                    setStatus('error');
                    setMessageText(data.message || 'Xác thực thanh toán thất bại.');
                }
            } catch (err) {
                console.error('Lỗi xác thực thanh toán:', err);
                setStatus('error');
                setMessageText('Không thể kết nối đến hệ thống xác thực.');
            }
        };

        verify();
    }, [location.search]);

    return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh', padding: '20px' }}>
            {status === 'loading' && (
                <div style={{ textAlign: 'center' }}>
                    <Spin size="large" />
                    <p style={{ marginTop: '16px', fontSize: '1.1rem', color: '#555' }}>{messageText}</p>
                </div>
            )}

            {status === 'success' && (
                <Result
                    status="success"
                    title="Đặt phòng thành công!"
                    subTitle={messageText}
                    extra={[
                        <Button type="primary" key="home" onClick={() => navigate('/')} size="large">
                            Trang chủ
                        </Button>,
                        <Button key="profile" onClick={() => navigate('/profile')} size="large">
                            Xem lịch sử đặt phòng
                        </Button>
                    ]}
                />
            )}

            {status === 'error' && (
                <Result
                    status="error"
                    title="Thanh toán thất bại"
                    subTitle={messageText}
                    extra={[
                        <Button type="primary" key="retry" onClick={() => navigate('/')} size="large">
                            Về trang chủ
                        </Button>
                    ]}
                />
            )}
        </div>
    );
}

export default VNPayCallback;
