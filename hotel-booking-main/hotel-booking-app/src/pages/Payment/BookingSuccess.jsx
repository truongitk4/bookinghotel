import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Result, Button, Card, Typography } from 'antd';
import { CheckCircleFilled } from '@ant-design/icons';

const { Title, Paragraph, Text } = Typography;

export function BookingSuccess() {
    const navigate = useNavigate();

    return (
        <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            minHeight: '80vh', 
            background: 'linear-gradient(135deg, #f5f7fa 0%, #e4e8f0 100%)',
            padding: '40px 20px'
        }}>
            <Card style={{ 
                maxWidth: 600, 
                width: '100%', 
                borderRadius: '16px', 
                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.05)',
                border: 'none',
                textAlign: 'center',
                padding: '24px'
            }}>
                <Result
                    icon={<CheckCircleFilled style={{ fontSize: '72px', color: '#52c41a' }} />}
                    title={
                        <Title level={2} style={{ color: '#2c3e50', margin: '12px 0 0 0' }}>
                            Đặt Phòng Thành Công!
                        </Title>
                    }
                    subTitle={
                        <Paragraph style={{ fontSize: '1.1rem', color: '#7f8c8d', marginTop: '12px' }}>
                            Cảm ơn bạn đã lựa chọn dịch vụ của chúng tôi. Yêu cầu đặt phòng của bạn đã được tiếp nhận và xử lý thành công.
                        </Paragraph>
                    }
                    extra={[
                        <Button 
                            type="primary" 
                            key="home" 
                            onClick={() => navigate('/')} 
                            size="large"
                            style={{ 
                                height: '48px', 
                                padding: '0 32px', 
                                fontSize: '1rem', 
                                borderRadius: '8px',
                                background: '#0066cc',
                                borderColor: '#0066cc'
                            }}
                        >
                            Quay lại Trang chủ
                        </Button>,
                        <Button 
                            key="profile" 
                            onClick={() => navigate('/profile')} 
                            size="large"
                            style={{ 
                                height: '48px', 
                                padding: '0 32px', 
                                fontSize: '1rem', 
                                borderRadius: '8px'
                            }}
                        >
                            Xem lịch sử đặt phòng
                        </Button>
                    ]}
                />
            </Card>
        </div>
    );
}

export default BookingSuccess;
