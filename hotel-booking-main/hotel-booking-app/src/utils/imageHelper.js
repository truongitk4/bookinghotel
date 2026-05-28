import { baseURL } from "./request";

export const getFullImageUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    
    // Normalize base and path to avoid double slashes
    const base = baseURL.endsWith("/") ? baseURL.slice(0, -1) : baseURL;
    const path = url.startsWith("/") ? url : "/" + url;
    
    return `${base}${path}`;
};
