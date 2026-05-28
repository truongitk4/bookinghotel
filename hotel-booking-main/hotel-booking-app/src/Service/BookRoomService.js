import { post, put } from '../utils/request'

export const bookRoom = async (roomid, userid, options) => {
    return await post(`bookings/book-room/${roomid}/${userid}`, options);
}

export const cancelBooking = async (bookingId) => {
    return await put(`bookings/cancel/${bookingId}`);
}