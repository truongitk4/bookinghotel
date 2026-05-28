import { postFormData } from "../utils/request";

export const uploadMultipleImages = async (formData) => {
    return await postFormData("images/upload-multiple", formData);
};

export const uploadSingleImage = async (formData) => {
    return await postFormData("images/upload", formData);
};
