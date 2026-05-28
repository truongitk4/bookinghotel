import { Button, Form, Input, InputNumber, message, Modal } from "antd";
import { EditOutlined } from '@ant-design/icons';
import { useState } from "react";
import { updateHotel } from "../../Service/HotelService";
import MapComponent from "../../components/GoogleMap";

function EditHotel(props) {
    const { hotel, reLoad } = props;
    const [isShowModal, setIsShowModal] = useState(false);
    const [loading, setLoading] = useState(false);
    const [isMapModalVisible, setIsMapModalVisible] = useState(false);
    const [form] = Form.useForm();

    const handleCancel = () => {
        setIsShowModal(false);
    };

    const showModal = () => {
        setIsShowModal(true);
        form.setFieldsValue(hotel);
    };

    const handleLocationSelect = (location) => {
        form.setFieldsValue({
            address: location.address,
            linkMap: location.url
        });
        setIsMapModalVisible(false);
        message.success('Đã cập nhật địa chỉ từ bản đồ');
    };

    const handleSubmit = async (values) => {
        setLoading(true);
        try {
            const formData = new FormData();
            Object.keys(values).forEach(key => {
                if (values[key] !== undefined && values[key] !== null) {
                    formData.append(key, values[key]);
                }
            });

            const response = await updateHotel(hotel.id, formData);
            if (response.statusCode === 200) {
                message.success("Cập nhật thông tin khách sạn thành công!");
                setIsShowModal(false);
                reLoad();
            } else {
                message.error(response.message || "Cập nhật thất bại");
            }
        } catch (error) {
            message.error("Lỗi khi cập nhật khách sạn");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Button
                type="primary"
                icon={<EditOutlined />}
                onClick={showModal}
                style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
            >
                Sửa KS
            </Button>

            <Modal
                title="Sửa thông tin khách sạn"
                open={isShowModal}
                onCancel={handleCancel}
                footer={null}
                width={800}
            >
                <Form
                    onFinish={handleSubmit}
                    layout="vertical"
                    form={form}
                >
                    <Form.Item label="Tên khách sạn" name="name" rules={[{ required: true }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item label="Địa chỉ" name="address" rules={[{ required: true }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item label="Link Google Maps" name="linkMap">
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <Input placeholder="Ví dụ: https://www.google.com/maps/..." />
                            <Button
                                type="default"
                                onClick={() => {
                                    const url = form.getFieldValue('linkMap');
                                    if (url) window.open(url, '_blank');
                                    else message.warning('Chưa có link để mở!');
                                }}
                            >
                                Mở thử
                            </Button>
                            <Button type="primary" onClick={() => setIsMapModalVisible(true)}>Chọn từ bản đồ</Button>
                        </div>
                    </Form.Item>
                    <Form.Item label="Mô tả" name="description">
                        <Input.TextArea rows={4} />
                    </Form.Item>
                    <div style={{ display: 'flex', gap: '20px' }}>
                        <Form.Item label="Đánh giá (sao)" name="rate" style={{ flex: 1 }}>
                            <InputNumber min={1} max={5} style={{ width: '100%' }} />
                        </Form.Item>
                        <Form.Item label="Giờ check-in" name="checkInTime" style={{ flex: 1 }}>
                            <Input placeholder="vd: 14:00" />
                        </Form.Item>
                        <Form.Item label="Giờ check-out" name="checkOutTime" style={{ flex: 1 }}>
                            <Input placeholder="vd: 12:00" />
                        </Form.Item>
                    </div>

                    <Form.Item>
                        <Button type="primary" htmlType="submit" loading={loading} block>
                            Cập nhật
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>

            <Modal
                title="Chọn vị trí trên bản đồ"
                open={isMapModalVisible}
                onCancel={() => setIsMapModalVisible(false)}
                footer={null}
                width={800}
            >
                <div style={{ height: '500px' }}>
                    <MapComponent isPicker={true} onLocationSelect={handleLocationSelect} />
                </div>
            </Modal>
        </>
    );
}

export default EditHotel;

