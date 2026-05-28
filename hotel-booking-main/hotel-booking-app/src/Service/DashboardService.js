import { get, baseURL } from "../utils/request";

export const getStats = async () =>{
    return await get(`stats/all`);
}

export const getStatsByPeriod = async (period) =>{
    return await get(`stats/${period}`);
}


export const getBookings = async () =>{
    return await get(`bookings/all`);
}

export const getRooms = async () =>{
    return await get(`rooms/all`);
}



export const getFeedback = async () =>{
    return await get(`feedback`);
}

export const getNotifications = async () =>{
    return await get(`notifications`);
}


export const getAdditionalStats = async () =>{
    return await get(`additionalStats`);
}

export const downloadReportPdf = (period) => {
    window.open(`${baseURL}stats/report/pdf?period=${period}`, '_blank');
}
