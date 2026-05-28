import { get } from "../utils/request";

export const getAllHolidays = async () => {
    try {
        return await get('holidays');
    } catch (error) {
        console.error("Error fetching holidays:", error);
        return [];
    }
};

