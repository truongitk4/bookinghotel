import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getHotelByID } from "../../Service/HotelService";
import { FaLocationDot } from "react-icons/fa6";
import { Button, Col, DatePicker, Flex, Form, InputNumber, Row, Table, Tag, Tooltip, notification, Badge, Spin, Input, Alert, Rate } from "antd";
import dayjs from 'dayjs';

import ImageSlider from "../../components/ImageSlider";
import './Detail.scss';
import StarRating from "../../components/StarRating";
import { CheckCircleOutlined } from "@ant-design/icons";
import { TbParkingCircle } from "react-icons/tb";
import { TiStarFullOutline, TiStarOutline } from "react-icons/ti";
import { getFullImageUrl } from "../../utils/imageHelper";
import MapComponent from "../../components/GoogleMap";
import { checkRoomAvailability } from "../../Service/AvailabilityService";
import { getReviewsByHotelId, addReview, canUserReview } from "../../Service/ReviewService";
import { getAllHolidays } from "../../Service/HolidayService";
import { useTranslation } from "react-i18next";



function Detail() {
    const [data, setData] = useState();
    const param = useParams();
    const [form] = Form.useForm();
    const [time, setTime] = useState();
    const [selectedRoomTypeId, setSelectedRoomTypeId] = useState(null);
    const navigate = useNavigate();
    const { t } = useTranslation();

    const [bookedRooms, setBookedRooms] = useState({}); // { roomTypeId: true/false }
    const [checkingAvailability, setCheckingAvailability] = useState(false);
    const [reviews, setReviews] = useState([]);
    const [holidays, setHolidays] = useState([]);
    const [isHoliday, setIsHoliday] = useState(false);
    const [activeHoliday, setActiveHoliday] = useState(null);
    const [userCanReview, setUserCanReview] = useState(false);


    const availableServices = [
        'Xe đưa đón sân bay',
        'Phòng gia đình',
        'Phòng không hút thuốc',
        'Chỗ đỗ xe miễn phí',
        'Lễ tân 24 giờ',
        'Sân thượng / hiên',
        'Dịch vụ phòng',
        'Thang máy',
        'Giặt ủi',
        'Spa & massage',
        'Phòng gym',
    ];

    useEffect(() => {
        const fetchHotel = async () => {
            const response = await getHotelByID(param.id);
            setData(response?.hotelList?.[0]);
        };
        const fetchReviews = async () => {
            const response = await getReviewsByHotelId(param.id);
            setReviews(response?.reviewList || []);
        };
        const fetchHolidays = async () => {
            const hols = await getAllHolidays();
            setHolidays(hols);
        };
        const checkReviewStatus = async () => {
            const uid = localStorage.getItem("userId");
            if (uid) {
                const res = await canUserReview(param.id, uid);
                setUserCanReview(res.canReview || false);
            }
        };

        // Tải dữ liệu lần đầu
        fetchHotel();
        fetchReviews();
        fetchHolidays();
        checkReviewStatus();

        // Polling: tự động làm mới trạng thái phòng mỗi 60 giây
        const pollingInterval = setInterval(() => {
            fetchHotel();
        }, 60000);

        // Dọn dẹp interval khi rời trang
        return () => clearInterval(pollingInterval);
    }, [param]);

    const handleDatePicker = async (e) => {
        setTime(e);
        if (!e || e.length < 2) {
            setBookedRooms({});
            return;
        }

        const checkIn = e[0].format("YYYY-MM-DDTHH:mm:ss");
        const checkOut = e[1].format("YYYY-MM-DDTHH:mm:ss");

        // Check if check-in date is a holiday
        const checkInDateOnly = e[0].format("YYYY-MM-DD");
        const foundHoliday = holidays.find(h => h.holidayDate === checkInDateOnly);
        if (foundHoliday) {
            setIsHoliday(true);
            setActiveHoliday(foundHoliday);
        } else {
            setIsHoliday(false);
            setActiveHoliday(null);
        }

        // Kiểm tra từng loại phòng
        const roomTypes = data?.roomTypes || [];
        if (roomTypes.length === 0) return;

        setCheckingAvailability(true);
        const results = {};
        await Promise.all(
            roomTypes.map(async (room) => {
                const available = await checkRoomAvailability(room.id, checkIn, checkOut);
                results[room.id] = !available; // true = đã bị đặt
            })
        );
        setBookedRooms(results);
        setCheckingAvailability(false);
    };

    const handleScrollToBookRoom = () => {
        const bookRoomSection = document.getElementById("bookRoom");
        if (bookRoomSection) {
            bookRoomSection.scrollIntoView({ behavior: "smooth" });
        }
    };

    const handleBookRoom = (id) => {
        setSelectedRoomTypeId(id);
        form.submit();
    };

    const disabledDate = (current) => {
        // Can not select days before today
        return current && current < dayjs().startOf('day');
    };

    const handleFormSubmit = (values) => {
        if (time && selectedRoomTypeId) {
            const [check_in_date, check_out_date] = time.map(date => date.format("YYYY-MM-DDTHH:mm:ss"));

            const bookingData = {
                hotelId: param.id,
                roomId: selectedRoomTypeId,
                checkInDate: check_in_date,
                checkOutDate: check_out_date,
                numGuests: values.numGuests || 1,
            };

            navigate("/payment", { state: { bookingData } });
        }
    };


    const dataSource = data?.roomTypes ?? [];

    const columns = [
        {
            title: t('detail.room_type'),
            dataIndex: 'name',
            key: 'name',
            render: (text) => text || "Chưa xác định",
        },
        {
            title: t('detail.beds'),
            dataIndex: 'quantityBed',
            key: 'quantityBed',
            render: (value) => value !== undefined ? value : "Chưa xác định",
        },
        {
            title: t('detail.guests'),
            dataIndex: 'quantityPeople',
            key: 'quantityPeople',
            render: (value) => value !== undefined ? value : "Chưa xác định",
        },
        {
            title: t('detail.area'),
            dataIndex: 'roomArea',
            key: 'roomArea',
            render: (roomArea) => roomArea !== undefined ? `${roomArea} m²` : "Chưa xác định",
        },
        {
            title: t('detail.status'),
            dataIndex: 'status',
            key: 'status',
            render: (status, record) => {
                const isBooked = bookedRooms[record.id];
                const displayStatus = isBooked ? 'BOOKED' : status;
                return (
                    <Tag color={displayStatus === 'AVAILABLE' ? 'green' : 'red'}>
                        {displayStatus === 'AVAILABLE' ? 'Còn trống' : 'Đã được đặt'}
                    </Tag>
                );
            },
        },

        {
            title: t('detail.amenities'),
            dataIndex: 'amenities',
            key: 'amenities',
            render: (amenities) => (
                <div>
                    {Array.isArray(amenities) && amenities.length > 0 ? (
                        amenities.map((item) => (
                            <Tag key={item.id || item.name} color="processing">
                                {item.name || "Tiện ích không xác định"}
                            </Tag>
                        ))
                    ) : (
                        <span>Không có tiện ích</span>
                    )}
                </div>
            ),
        },
        {
            title: t('detail.price'),
            dataIndex: 'price',
            key: 'price',
            render: (price) => {
                if (price === undefined) return "Chưa xác định";
                if (isHoliday && activeHoliday) {
                    const discount = activeHoliday.discountPercentage / 100;
                    const discountedPrice = price * (1 - discount);
                    return (
                        <div>
                            <div style={{ textDecoration: 'line-through', color: '#888', fontSize: '12px' }}>
                                {price.toLocaleString('vi-VN')} VND
                            </div>
                            <div style={{ color: '#ff4d4f', fontWeight: 'bold' }}>
                                {discountedPrice.toLocaleString('vi-VN')} VND
                                <Badge count={`-${activeHoliday.discountPercentage}%`} style={{ backgroundColor: '#ff4d4f', marginLeft: '5px' }} />
                            </div>
                            <div style={{ fontSize: '11px', color: '#52c41a' }}>
                                Lễ: {activeHoliday.name}
                            </div>
                        </div>
                    );
                }
                return `${price.toLocaleString('vi-VN')} VND`;
            },
        },
        {
            title: t('detail.action'),
            dataIndex: 'id',
            key: 'action',
            render: (id, record) => {
                const isBooked = bookedRooms[id];
                const noDate = !time || time.length < 2;
                const userId = localStorage.getItem("userId");
                const noLogin = !userId;

                let tooltipMsg = '';
                if (noLogin) tooltipMsg = 'Vui lòng đăng nhập trước khi đặt phòng!';
                else if (noDate) tooltipMsg = 'Vui lòng chọn ngày Check-in & Check-out ở phía trên!';
                else if (isBooked) tooltipMsg = 'Rất tiếc, loại phòng này đã hết chỗ trong khoảng thời gian bạn chọn!';

                return (
                    <Tooltip title={tooltipMsg}>
                        <span>
                            <Button
                                type="primary"
                                danger={isBooked}
                                disabled={noDate || noLogin || isBooked || checkingAvailability}
                                onClick={() => handleBookRoom(id)}
                                style={{ width: '100%' }}
                            >
                                {checkingAvailability ? <Spin size="small" /> : (isBooked ? 'Hết phòng' : 'Đặt ngay')}
                            </Button>
                        </span>
                    </Tooltip>
                );
            },
        },

    ];



    return (
        <>
            {!data ? (
                <div>Đang tải...</div>
            ) : (
                <>
                    <h1 className="title">{data.name} <StarRating rate={data.rate} /></h1>
                    <div className="address">
                        <a href={data.linkMap} target="_blank" rel="noopener noreferrer">
                            <FaLocationDot style={{ marginRight: "10px" }} />
                            {data.address}
                        </a>
                    </div>
                    <Row gutter={[20, 20]}>
                        <Col xxl={18} xl={18} lg={18} md={24} sm={24} span={24}>
                            <div className="slide">
                                <ImageSlider images={(data?.images || []).map((item) => getFullImageUrl(item.imageUrl))} />
                            </div>
                        </Col>
                        <Col xxl={6} xl={6} lg={6} md={24} sm={24} span={24}>
                            <div className="box-evaluate">
                                <div className="box-evaluate__1">
                                    <Button type="primary" onClick={handleScrollToBookRoom}>
                                        Đặt ngay
                                    </Button>
                                </div>
                                <div>
                                    {data.rate >= 4 ? (
                                        <div className="box-evaluate__2">
                                            <div>
                                                <div className="type">VIP</div>
                                                <div className='quantity-review'>Lượt đánh giá</div>
                                            </div>
                                            <div className="rateStar">{data.rate} sao</div>
                                        </div>
                                    ) : (
                                        <div className="box-evaluate__2">
                                            <div>
                                                <div className="type">Thường</div>
                                                <div className='quantity-review'>Lượt đánh giá</div>
                                            </div>
                                            <div className="rateStar">{data.rate} sao</div>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="map-container" style={{ marginTop: '20px' }}>
                                <MapComponent address={data.address} />
                            </div>
                        </Col>
                    </Row>
                    <Row gutter={[30, 20]}>
                        <Col xxl={16} xl={16} lg={16} md={24} sm={24} span={24}>
                            <div className="description">
                                <p>Khách sạn Sunrise Ocean tọa lạc ngay trung tâm thành phố, chỉ cách bãi biển vài bước chân, mang đến không gian kiến trúc hiện đại, sang trọng cùng tầm nhìn hướng biển tuyệt đẹp.</p>
                                <p>Với nhiều hạng phòng từ Standard, Deluxe đến Suite, mỗi phòng được thiết kế tinh tế, thoáng đãng và trang bị đầy đủ tiện nghi như điều hòa, TV màn hình phẳng, minibar, két an toàn cá nhân và Wi-Fi tốc độ cao, bạn sẽ có trải nghiệm nghỉ dưỡng thoải mái và đẳng cấp.</p>
                                <p>Khách sạn còn sở hữu hồ bơi ngoài trời, phòng gym & spa, nhà hàng phục vụ ẩm thực địa phương và quốc tế, quầy bar trên tầng thượng cùng dịch vụ phòng 24/7 và đưa đón sân bay (có phụ phí).</p>
                                <p>Đội ngũ nhân viên thân thiện, chuyên nghiệp luôn sẵn sàng hỗ trợ check-in/check-out nhanh chóng, tư vấn và đặt tour tham quan cho khách.</p>
                                <p>Đặc biệt, bạn sẽ được hưởng ưu đãi giảm 10% khi đặt phòng trước 30 ngày và miễn phí bữa sáng buffet cho trẻ em dưới 6 tuổi, cùng nhiều combo nghỉ dưỡng + spa tiết kiệm.</p>
                            </div>
                            <div>
                                <h3>Các tiện nghi được ưa chuộng nhất</h3>
                                <div className="service">
                                    <Flex gap="4px 0" wrap>
                                        {Array.isArray(availableServices) && availableServices.length > 0 ? (
                                            availableServices.map((item) => (
                                                <Tag
                                                    key={item.id || item}
                                                    className="service__item"
                                                    icon={<CheckCircleOutlined />}
                                                    color="processing"
                                                >
                                                    {item}
                                                </Tag>
                                            ))
                                        ) : (
                                            <span>Không có dịch vụ</span>
                                        )}
                                    </Flex>
                                </div>
                            </div>
                        </Col>
                        <Col xxl={8} xl={8} lg={8} md={0} sm={0} span={0}>
                            <div className="box-outstanding">
                                <h3>Điểm nổi bật của chỗ nghỉ</h3>
                                <div className="wrap">
                                    <TbParkingCircle className="icon-park" />
                                    <p className="desc">Có bãi đậu xe riêng miễn phí ở khách sạn này</p>
                                </div>
                                <h3>Khách trung thành</h3>
                                <p className="desc">Chỗ nghỉ này có nhiều khách trở lại hơn hầu hết các chỗ nghỉ khác.</p>
                                <Button type="primary" onClick={handleScrollToBookRoom} block>
                                    Đặt ngay
                                </Button>
                            </div>
                        </Col>
                    </Row>
                    <Form
                        layout="vertical"
                        form={form}
                        onFinish={handleFormSubmit}
                        initialValues={{ numGuests: 1 }}
                    >
                        <Row gutter={20}>
                            <Col span={12}>
                                <Form.Item
                                    name="dateRange"
                                    label="Thời gian lưu trú"
                                    rules={[
                                        {
                                            required: true,
                                            message: 'Hãy chọn ngày đặt phòng',
                                        },
                                    ]}
                                >
                                    <DatePicker.RangePicker
                                        className="date-picker"
                                        onChange={handleDatePicker}
                                        showTime={{ format: 'HH:mm' }}
                                        format='DD-MM-YYYY HH:mm'
                                        style={{ width: '100%' }}
                                        disabledDate={disabledDate}
                                    />
                                </Form.Item>
                            </Col>
                            <Col span={12}>
                                <Form.Item
                                    name="numGuests"
                                    label="Số lượng khách"
                                    rules={[{ required: true, message: 'Nhập số khách' }]}
                                >
                                    <InputNumber min={1} max={10} style={{ width: '100%' }} />
                                </Form.Item>
                            </Col>
                        </Row>
                        <Form.Item>
                            {dataSource.length > 0 ? (
                                <Table id="bookRoom" dataSource={dataSource} columns={columns} rowKey='id' />
                            ) : (
                                <Alert
                                    message="Thông báo"
                                    description="Rất tiếc, hiện tại khách sạn này chưa cập nhật danh sách phòng hoặc đã hết phòng. Vui lòng quay lại sau hoặc chọn khách sạn khác!"
                                    type="warning"
                                    showIcon
                                    style={{ marginTop: '20px' }}
                                />
                            )}
                        </Form.Item>

                    </Form>

                    <h1>{t('detail.reviews')}</h1>
                    <div className="reviews-section" style={{ marginTop: '20px' }}>
                        {localStorage.getItem("userId") ? (
                            userCanReview ? (
                                <div className="add-review-form" style={{ marginBottom: '30px', padding: '20px', background: '#f9f9f9', borderRadius: '8px' }}>
                                    <h3>Gửi đánh giá của bạn</h3>
                                    <Form
                                        layout="vertical"
                                        onFinish={async (values) => {
                                            const reviewData = {
                                                rating: values.rating,
                                                content: values.content,
                                                hotelId: param.id,
                                                userId: localStorage.getItem("userId")
                                            };
                                            const res = await addReview(reviewData);
                                            if (res.statusCode === 200) {
                                                notification.success({ message: "Gửi đánh giá thành công!" });
                                                const updatedReviews = await getReviewsByHotelId(param.id);
                                                setReviews(updatedReviews?.reviewList || []);
                                                setUserCanReview(false);
                                            } else {
                                                notification.error({ message: res.message || "Lỗi khi gửi đánh giá" });
                                            }
                                        }}
                                    >
                                        <Form.Item name="rating" label="Số sao" rules={[{ required: true, message: 'Vui lòng chọn số sao' }]}>
                                            <Rate allowHalf />
                                        </Form.Item>
                                        <Form.Item name="content" label="Nội dung" rules={[{ required: true, message: 'Vui lòng nhập nội dung đánh giá' }]}>
                                            <Input.TextArea rows={4} placeholder="Chia sẻ trải nghiệm của bạn..." />
                                        </Form.Item>
                                        <Button type="primary" htmlType="submit">Gửi đánh giá</Button>
                                    </Form>
                                </div>
                            ) : (
                                <Alert
                                    message="Thông báo"
                                    description="Chỉ những khách hàng đã từng đặt phòng và nhận phòng tại khách sạn này mới có thể để lại đánh giá."
                                    type="info"
                                    showIcon
                                    style={{ marginBottom: '30px' }}
                                />
                            )
                        ) : (
                            <Alert
                                message="Thông báo"
                                description="Vui lòng đăng nhập để gửi đánh giá."
                                type="warning"
                                showIcon
                                style={{ marginBottom: '30px' }}
                            />
                        )}

                        <div className="reviews-list">
                            {reviews && reviews.length > 0 ? (
                                reviews.map((review) => (
                                    <div key={review.id} className="review-item" style={{ marginBottom: '20px', borderBottom: '1px solid #eee', paddingBottom: '15px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <strong style={{ fontSize: '16px' }}>{review.userName || "Khách ẩn danh"}</strong>
                                                <StarRating rate={review.rating} />
                                            </div>
                                            <span style={{ color: '#888', fontSize: '13px' }}>
                                                {dayjs(review.createdAt).format("DD/MM/YYYY HH:mm")}
                                            </span>
                                        </div>
                                        <p style={{ marginTop: '10px', fontSize: '15px', color: '#444' }}>{review.content}</p>
                                    </div>
                                ))
                            ) : (
                                <p style={{ fontStyle: 'italic', color: '#888' }}>Chưa có đánh giá nào cho khách sạn này.</p>
                            )}
                        </div>
                    </div>
                </>
            )}
        </>
    );
}

const StarRatingInput = ({ value, onChange }) => {
    return (
        <div style={{ fontSize: '24px', cursor: 'pointer', display: 'flex', gap: '5px' }}>
            {[1, 2, 3, 4, 5].map((star) => (
                <span key={star} onClick={() => onChange(star)}>
                    {star <= (value || 0) ? (
                        <TiStarFullOutline style={{ color: '#ffc107' }} />
                    ) : (
                        <TiStarOutline style={{ color: '#ccc' }} />
                    )}
                </span>
            ))}
        </div>
    );
};


export default Detail;