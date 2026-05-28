import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Card, Typography, Row, Col, Form, Input, Checkbox, Alert, notification, message, Steps } from 'antd';
import { format, isValid } from 'date-fns';
import { getHotelByID } from '../../Service/HotelService';
import './Payment.scss';
import { bookRoom } from '../../Service/BookRoomService';
import QRcode from './QRcode';

const { Text } = Typography;

function Payment() {
    const location = useLocation();
    const navigate = useNavigate();
    const [isLoading, setIsLoading] = useState(false);
    const [form] = Form.useForm();
    const [agreePolicy, setAgreePolicy] = useState(false);
    const [hotel, setHotel] = useState(null);
    const [error, setError] = useState('');
    const [currentStep, setCurrentStep] = useState(0); // 0: Nhập thông tin, 1: Quét mã thanh toán
    const [paymentMethod, setPaymentMethod] = useState('vnpay'); // 'vnpay' hoặc 'direct'

    const bookingData = location.state?.bookingData;

    const hotelId = bookingData?.hotelId?.trim();
    const roomTypeId = bookingData?.roomId?.trim();
    const userId = localStorage.getItem("userId")?.trim();
    const checkInDate = bookingData?.checkInDate;
    const checkOutDate = bookingData?.checkOutDate;
    const currency = 'VND';

    const price = hotel && hotel.roomTypes ? hotel.roomTypes.find(r => r.id === roomTypeId)?.price || 0 : 0;

    const formattedDate =
        checkInDate && checkOutDate &&
            isValid(new Date(checkInDate)) &&
            isValid(new Date(checkOutDate))
            ? `${format(new Date(checkInDate), 'dd/MM/yyyy HH:mm')} - ${format(new Date(checkOutDate), 'dd/MM/yyyy HH:mm')}`
            : 'Không xác định';

    const handleNextStep = () => {
        form.validateFields()
            .then(() => {
                if (!agreePolicy) {
                    message.warning('Vui lòng đồng ý với các điều khoản.');
                    return;
                }
                setCurrentStep(1);
            })
            .catch((errorInfo) => {
                console.log('Validation Failed:', errorInfo);
                message.error('Vui lòng điền đầy đủ và đúng định dạng các thông tin bắt buộc.');
            });
    };

    const handleDirectConfirm = async () => {
        if (!userId) {
            notification.error({
                message: 'Chưa đăng nhập',
                description: 'Vui lòng đăng nhập để thực hiện thanh toán.',
            });
            navigate('/auth');
            return;
        }

        setError('');
        setIsLoading(true);

        try {
            // Bước 1: Kiểm tra lại tính khả dụng của phòng ngay trước khi lưu booking
            const params = new URLSearchParams({
                roomTypeId: roomTypeId,
                checkIn: checkInDate,
                checkOut: checkOutDate,
            });
            const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:8089';
            const availabilityRes = await fetch(`${apiUrl}/bookings/check-availability?${params.toString()}`);
            const availabilityData = await availabilityRes.json();

            if (availabilityData.message !== 'AVAILABLE') {
                notification.error({
                    message: 'Phòng không còn khả dụng',
                    description: 'Rất tiếc, loại phòng này vừa mới hết chỗ hoặc đã có người đặt trong lúc bạn thao tác. Vui lòng chọn thời gian hoặc loại phòng khác.',
                });
                setIsLoading(false);
                return;
            }

            const payload = {
                checkInDate: bookingData.checkInDate,
                checkOutDate: bookingData.checkOutDate,
                numGuests: bookingData.numGuests || 1,
                status: 'PENDING',
            };

            console.log('Sending payload:', payload);

            const response = await bookRoom(roomTypeId, userId, payload);
            console.log('API Response:', response);

            if (response.statusCode === 200 && response.booking) {
                const bookingId = response.booking.id;

                // Gọi API xác nhận thanh toán trực tiếp để cập nhật status booking -> PAID và room -> BOOKED
                const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:8089';
                const confirmRes = await fetch(`${apiUrl}/bookings/payment/confirm/${bookingId}`, {
                    method: 'PUT'
                });
                const confirmData = await confirmRes.json();

                if (confirmRes.ok && confirmData.statusCode === 200) {
                    message.success('Đặt phòng và xác nhận thanh toán thành công!', 2);
                    setTimeout(() => {
                        navigate('/payment/success');
                    }, 1000);
                } else {
                    throw new Error(confirmData.message || 'Xác nhận thanh toán thất bại.');
                }
            } else {
                throw new Error(response.message || 'Đặt phòng thất bại.');
            }
        } catch (error) {
            notification.error({
                message: 'Thanh toán thất bại',
                description: error.message || 'Không thể xác nhận thanh toán. Vui lòng thử lại.',
                duration: 5,
            });
            setError(error.message || 'Không thể xác nhận thanh toán. Vui lòng thử lại.');
            console.error('Lỗi thanh toán:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        const fetchAPI = async () => {
            if (!hotelId) return;
            try {
                const responseHotel = await getHotelByID(hotelId);
                setHotel(responseHotel.hotelList[0]);
            } catch (error) {
                setError('Lỗi khi lấy thông tin khách sạn.');
                console.error('Lỗi API:', error);
            }
        };

        fetchAPI();
    }, [hotelId]);

    if (!bookingData) {
        return (
            <Row justify="center" style={{ padding: '20px', minHeight: '100vh' }}>
                <Col xs={24} sm={20} md={16} lg={12}>
                    <Alert message="Không có dữ liệu đặt phòng." type="error" showIcon />
                </Col>
            </Row>
        );
    }

    return (
        <>
            <header className='header-payment'><h1>HotelBooking.com</h1></header>
            <main className='main-payment'>
                <Row className='row-container'>
                    <Col span={24} className='title' style={{ marginBottom: 24 }}>
                        <h1>Thanh Toán Đặt Phòng</h1>
                        <Steps
                            current={currentStep}
                            items={[
                                { title: 'Thông tin khách hàng' },
                                { title: 'Thanh toán VNPay' },
                            ]}
                            style={{ maxWidth: 600, margin: '20px auto' }}
                        />
                    </Col>

                    <Col xxl={8} xl={8} lg={8} md={24} sm={24} span={24} className='info'>
                        <Card className="info-card" title="Thông tin đặt phòng">
                            <Text>Tên khách sạn: </Text>
                            <Text strong>{hotel ? hotel.name || 'Không xác định' : 'Đang tải...'}</Text>
                            <br />
                            <br />
                            <Text>Loại phòng: </Text>
                            <Text strong>{hotel && hotel.roomTypes ? hotel.roomTypes.find(r => r.id === roomTypeId)?.name || 'Không xác định' : 'Đang tải...'}</Text>
                            <br />
                            <br />
                            <Text>Ngày đặt: </Text>
                            <Text strong>{formattedDate}</Text>
                            <br />
                            <br />
                            <Text>Giá: </Text>
                            <Text strong>{price.toLocaleString("vi-VN")} {currency}</Text>
                        </Card>
                        <br />
                        <Card className="info-card" title="Thời gian">
                            <Text>Check in: </Text>
                            <Text strong>{hotel ? hotel.checkInTime || 'Không có thông tin' : 'Đang tải...'}</Text>
                            <br />
                            <br />
                            <Text>Check out: </Text>
                            <Text strong>{hotel ? hotel.checkOutTime || 'Không có thông tin' : 'Đang tải...'}</Text>
                        </Card>
                    </Col>

                    <Col xxl={16} xl={16} lg={16} md={24} sm={24} span={24} className='user'>
                        {currentStep === 0 ? (
                            <>
                                <Card className="form-card info-card" title="Thông tin khách hàng">
                                    <Form
                                        form={form}
                                        layout="vertical"
                                        requiredMark={false}
                                        initialValues={{
                                            name: localStorage.getItem("fullName") || "",
                                            email: localStorage.getItem("email") || "",
                                            phone: localStorage.getItem("phone") || "",
                                        }}
                                    >
                                        <Form.Item
                                            label="Họ và tên"
                                            name="name"
                                            rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
                                        >
                                            <Input placeholder="Nhập họ và tên" size="large" />
                                        </Form.Item>
                                        <Form.Item
                                            label="Email"
                                            name="email"
                                            rules={[
                                                { required: true, message: 'Vui lòng nhập email' },
                                                { type: 'email', message: 'Email không đúng định dạng' },
                                            ]}
                                        >
                                            <Input placeholder="Nhập email" size="large" />
                                        </Form.Item>
                                        <Form.Item
                                            label="Số điện thoại"
                                            name="phone"
                                            rules={[
                                                { required: true, message: 'Vui lòng nhập số điện thoại' },
                                                { pattern: /^[0-9]+$/, message: 'Số điện thoại chỉ được chứa số' },
                                                { min: 10, message: 'Số điện thoại quá ngắn' },
                                            ]}
                                        >
                                            <Input placeholder="Nhập số điện thoại" size="large" />
                                        </Form.Item>
                                    </Form>
                                </Card>

                                <div className='submit' style={{ marginTop: '20px' }}>
                                    <Card className="policy-card" style={{ marginBottom: '16px' }}>
                                        <Checkbox
                                            checked={agreePolicy}
                                            onChange={(e) => setAgreePolicy(e.target.checked)}
                                        >
                                            Tôi đồng ý với <a href="/terms" target="_blank">Điều khoản dịch vụ</a> và{' '}
                                            <a href="/privacy" target="_blank">Chính sách bảo mật</a>
                                        </Checkbox>
                                    </Card>

                                    <Button
                                        type='primary'
                                        size="large"
                                        onClick={handleNextStep}
                                        disabled={!agreePolicy}
                                        style={{ width: '100%', height: '50px', fontSize: '1.1rem' }}
                                    >
                                        Tiếp tục thanh toán
                                    </Button>
                                </div>
                            </>
                        ) : (
                            <>
                                <Card className="info-card" title="Chọn phương thức thanh toán" style={{ marginBottom: '20px' }}>
                                    <Row gutter={16}>
                                        <Col span={12}>
                                            <Card 
                                                hoverable 
                                                onClick={() => setPaymentMethod('vnpay')}
                                                style={{ 
                                                    textAlign: 'center', 
                                                    borderColor: paymentMethod === 'vnpay' ? '#1677ff' : '#d9d9d9',
                                                    backgroundColor: paymentMethod === 'vnpay' ? '#e6f4ff' : '#fff',
                                                    borderWidth: paymentMethod === 'vnpay' ? '2px' : '1px'
                                                }}
                                            >
                                                <img
                                                    src="https://sandbox.vnpayment.vn/paymentv2/Images/about/logo-vnpay.png"
                                                    alt="VNPay Logo"
                                                    style={{ height: '35px', objectFit: 'contain', marginBottom: '10px' }}
                                                />
                                                <h4 style={{ margin: 0 }}>Cổng VNPay</h4>
                                            </Card>
                                        </Col>
                                        <Col span={12}>
                                            <Card 
                                                hoverable 
                                                onClick={() => setPaymentMethod('direct')}
                                                style={{ 
                                                    textAlign: 'center', 
                                                    borderColor: paymentMethod === 'direct' ? '#52c41a' : '#d9d9d9',
                                                    backgroundColor: paymentMethod === 'direct' ? '#f6ffed' : '#fff',
                                                    borderWidth: paymentMethod === 'direct' ? '2px' : '1px',
                                                    padding: '8px 0'
                                                }}
                                            >
                                                <div style={{ fontSize: '24px', marginBottom: '6px', lineHeight: 1 }}>
                                                    💵
                                                </div>
                                                <h4 style={{ margin: 0 }}>Thanh toán trực tiếp</h4>
                                            </Card>
                                        </Col>
                                    </Row>
                                </Card>

                                {paymentMethod === 'vnpay' ? (
                                    <QRcode price={price} />
                                ) : (
                                    <Card className="info-card" title="Thanh toán trực tiếp & Xác nhận ngay">
                                        <div style={{ textAlign: 'center', padding: '10px 0' }}>
                                            <div style={{ fontSize: '48px', marginBottom: '15px' }}>🏨</div>
                                            <h3>Xác nhận thanh toán trực tiếp</h3>
                                            <p style={{ color: '#666', fontSize: '14px' }}>
                                                Bạn sẽ thanh toán trực tiếp tại khách sạn khi nhận phòng. Đơn đặt phòng sẽ được xác nhận ngay lập tức trên hệ thống và phòng của bạn sẽ được giữ chỗ.
                                            </p>
                                            <div style={{ marginTop: '20px', fontSize: '1.2rem', color: '#52c41a', fontWeight: 'bold' }}>
                                                Tổng số tiền cần thanh toán: {price.toLocaleString("vi-VN")} VND
                                            </div>
                                        </div>
                                    </Card>
                                )}

                                <div className='submit' style={{ marginTop: '20px', display: 'flex', gap: '12px' }}>
                                    <Button
                                        size="large"
                                        onClick={() => setCurrentStep(0)}
                                        style={{ flex: 1, height: '50px' }}
                                    >
                                        Quay lại
                                    </Button>
                                    <Button
                                        type='primary'
                                        size="large"
                                        onClick={handleDirectConfirm}
                                        loading={isLoading}
                                        disabled={isLoading}
                                        style={{ 
                                            flex: 2, 
                                            height: '50px', 
                                            fontSize: '1.1rem', 
                                            backgroundColor: paymentMethod === 'vnpay' ? '#1677ff' : '#52c41a', 
                                            borderColor: paymentMethod === 'vnpay' ? '#1677ff' : '#52c41a' 
                                        }}
                                    >
                                        {isLoading 
                                            ? 'Đang xử lý...' 
                                            : paymentMethod === 'vnpay' 
                                                ? 'Xác nhận đã thanh toán VNPay' 
                                                : 'Xác nhận thanh toán trực tiếp'
                                        }
                                    </Button>
                                </div>
                            </>
                        )}

                        {error && (
                            <Alert
                                message={error}
                                type="error"
                                showIcon
                                style={{ marginTop: '16px' }}
                                closable
                                onClose={() => setError('')}
                            />
                        )}
                    </Col>
                </Row>
            </main>
        </>
    );
}

export default Payment;