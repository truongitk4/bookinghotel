import { get, post, del } from "../utils/request";

export const addReview = async (reviewData) => {
    try {
        return await post('reviews/add', reviewData);
    } catch (error) {
        return { statusCode: 500, message: error.message };
    }
};

export const getReviewsByHotelId = async (hotelId) => {
    try {
        return await get(`reviews/hotel/${hotelId}`);
    } catch (error) {
        console.error("Error fetching reviews:", error);
        return { reviewList: [] };
    }
};

export const deleteReview = async (reviewId) => {
    try {
        return await del(`reviews/delete/${reviewId}`);
    } catch (error) {
        return { statusCode: 500, message: error.message };
    }
};

export const canUserReview = async (hotelId, userId) => {
    try {
        return await get(`reviews/can-review/${hotelId}/${userId}`);
    } catch (error) {
        return { statusCode: 500, canReview: false };
    }
};

