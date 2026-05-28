import { get, post, postFormData } from '../utils/request'

export const getHotels = async () =>{
    return await get(`hotels/all`);
}

export const getHotelByID = async (id) =>{
    return await get(`hotels/hotel-by-id/${id}`);
}

export const getRating = async () =>{
    return await get(`hotels`);
}

export const createHotel = async (formData) => {
    return await postFormData(`hotels/add`, formData);
}

export const updateHotel = async (id, formData) => {
    return await postFormData(`hotels/update/${id}`, formData);
}



