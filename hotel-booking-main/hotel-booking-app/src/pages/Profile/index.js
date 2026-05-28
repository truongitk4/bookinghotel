import { useEffect, useState } from "react";
import { Card, Avatar, Button, Typography, Space, Table, Tag } from "antd";
import {
    MailOutlined,
    PhoneOutlined,
    UserOutlined,
    ArrowLeftOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import "./Profile.scss";
import { getUserById } from "../../Service/UserServices";
import { cancelBooking } from "../../Service/BookRoomService";
import { Modal, message } from "antd";

const { Title, Text } = Typography;

export default function Profile() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const userId = localStorage.getItem("userId")?.trim();
                if (!userId) return;

                const res = await getUserById(userId);
                const userData = res.user;
                console.log(userData);
                

                const enrichedBookings = (userData.bookings || []).map((b) => ({
                    ...b,
                    key: b.id,
                }));

                setUser({
                    ...userData,
                    bookings: enrichedBookings,
                });

                // Lưu thông tin vào localStorage để đồng bộ
                localStorage.setItem("fullName", userData.name || "Chưa có tên");
                localStorage.setItem("email", userData.email || "Chưa có email");
                localStorage.setItem("phone", userData.phoneNumber || "Chưa có số điện thoại");
            } catch (error) {
                console.error("Lỗi khi tải dữ liệu người dùng:", error);
            }
        };

        fetchUser();
    }, []);

    const handleCancel = (bookingId) => {
        Modal.confirm({
            title: "Xác nhận hủy phòng",
            content: "Bạn có chắc chắn muốn hủy đơn đặt phòng này không? Hành động này không thể hoàn tác.",
            okText: "Hủy phòng",
            okType: "danger",
            cancelText: "Quay lại",
            onOk: async () => {
                try {
                    const res = await cancelBooking(bookingId);
                    if (res.statusCode === 200) {
                        message.success("Hủy phòng thành công!");
                        // Refresh user data
                        const userId = localStorage.getItem("userId")?.trim();
                        const updateRes = await getUserById(userId);
                        const enrichedBookings = (updateRes.user.bookings || []).map((b) => ({
                            ...b,
                            key: b.id,
                        }));
                        setUser({
                            ...updateRes.user,
                            bookings: enrichedBookings,
                        });
                    } else {
                        message.error(res.message || "Không thể hủy phòng.");
                    }
                } catch (error) {
                    message.error("Lỗi khi hủy phòng.");
                }
            },
        });
    };

    const handleConfirmPayment = (bookingId) => {
        Modal.confirm({
            title: "Xác nhận thanh toán",
            content: "Bạn có chắc chắn muốn xác nhận thanh toán trực tiếp cho đơn đặt phòng này?",
            okText: "Xác nhận",
            cancelText: "Quay lại",
            onOk: async () => {
                try {
                    const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:8089';
                    const res = await fetch(`${apiUrl}/bookings/payment/confirm/${bookingId}`, {
                        method: 'PUT'
                    });
                    const data = await res.json();
                    if (res.ok && data.statusCode === 200) {
                        message.success("Xác nhận thanh toán thành công!");
                        // Refresh user data
                        const userId = localStorage.getItem("userId")?.trim();
                        const updateRes = await getUserById(userId);
                        const enrichedBookings = (updateRes.user.bookings || []).map((b) => ({
                            ...b,
                            key: b.id,
                        }));
                        setUser({
                            ...updateRes.user,
                            bookings: enrichedBookings,
                        });
                    } else {
                        message.error(data.message || "Không thể xác nhận thanh toán.");
                    }
                } catch (error) {
                    message.error("Lỗi khi xác nhận thanh toán.");
                }
            }
        });
    };

    const columns = [
        {
            title: "Loại phòng",
            dataIndex: "room",
            key: "roomName",
            render: (room) => <div>{room?.name || "Không rõ"}</div>,
        },
        {
            title: "Ngày nhận phòng",
            dataIndex: "checkInDate",
            key: "checkInDate",
            render: (date) => date ? new Date(date).toLocaleDateString('vi-VN') : "Chưa xác định",
        },
        {
            title: "Ngày trả phòng",
            dataIndex: "checkOutDate",
            key: "checkOutDate",
            render: (date) => date ? new Date(date).toLocaleDateString('vi-VN') : "Chưa xác định",
        },
        {
            title: "Tổng tiền",
            dataIndex: "totalPrice",
            key: "totalPrice",
            render: (price) => price != null ? `${Number(price).toLocaleString('vi-VN')} VND` : "N/A",
        },
        {
            title: "Trạng thái",
            dataIndex: "status",
            key: "status",
            render: (status) => {
                let color = "default";
                const lower = status?.toLowerCase();

                if (lower === "confirmed" || lower === "paid") color = "green";
                else if (lower === "pending") color = "orange";
                else if (lower === "canceled" || lower === "cancelled") color = "red"; 

                return <Tag color={color}>{status || "N/A"}</Tag>;
            },
        },
        {
            title: "Hành động",
            key: "action",
            render: (_, record) => {
                const isPending = record.status?.toLowerCase() === "pending";
                const isCancellable = record.status?.toLowerCase() === "pending" || record.status?.toLowerCase() === "confirmed" || record.status?.toLowerCase() === "paid";
                return (
                    <Space size="middle">
                        {isPending && (
                            <Button 
                                type="primary" 
                                size="small"
                                style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
                                onClick={() => handleConfirmPayment(record.id)}
                            >
                                Thanh toán
                            </Button>
                        )}
                        {isCancellable && (
                            <Button 
                                type="link" 
                                danger 
                                onClick={() => handleCancel(record.id)}
                                style={{ padding: 0 }}
                            >
                                Hủy phòng
                            </Button>
                        )}
                    </Space>
                );
            },
        },
    ];

    return (
        <div className="profile-container">
            <Card className="profile-card">
                <div className="profile-header">
                    <Button
                        type="link"
                        icon={<ArrowLeftOutlined />}
                        onClick={() => navigate(-1)}
                        className="profile-back-button"
                    >
                        Quay lại
                    </Button>
                </div>

                <div className="profile-horizontal">
                    <Avatar size={100} icon={<UserOutlined />} />
                    <div className="profile-info">
                        <Title level={3}>{user?.name || localStorage.getItem("fullName") || "Chưa có tên"}</Title>
                        <Space direction="vertical" size="small">
                            <Text>
                                <MailOutlined /> {user?.email || localStorage.getItem("email") || "Chưa có email"}
                            </Text>
                            <Text>
                                <PhoneOutlined /> {user?.phoneNumber || localStorage.getItem("phone") || "Chưa có số điện thoại"}
                            </Text>
                        </Space>
                    </div>
                </div>

                <div className="profile-extra">
                    <h2 style={{ marginBottom: "20px" }}>Danh sách phòng đã đặt:</h2>
                    <Table
                        dataSource={user?.bookings || []}
                        columns={columns}
                        pagination={false}
                        rowKey="key"
                    />
                </div>
            </Card>
        </div>
    );
}