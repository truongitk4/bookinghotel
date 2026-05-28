import { get } from '../utils/request';

/**
 * Kiểm tra xem 1 loại phòng có còn trống không trong khoảng thời gian đã chọn.
 * @returns {Promise<boolean>} true = còn trống, false = đã có người đặt
 */
export const checkRoomAvailability = async (roomTypeId, checkIn, checkOut) => {
    try {
        const params = new URLSearchParams({
            roomTypeId,
            checkIn,
            checkOut,
        });
        const res = await get(`bookings/check-availability?${params.toString()}`);
        return res?.message === 'AVAILABLE';
    } catch (e) {
        console.error('Lỗi kiểm tra phòng:', e);
        return true; // fallback: cho phép nếu không kiểm tra được
    }
};
