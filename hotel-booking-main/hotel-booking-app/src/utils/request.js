export const baseURL = process.env.REACT_APP_API_URL || "http://localhost:8089/"

async function checkResponse(response) {
    if (!response.ok) {
        // Đọc body json hoặc text 1 lần
        const contentType = response.headers.get("content-type");
        let errorMessage = `HTTP error! status: ${response.status}`;
        if (contentType && contentType.includes("application/json")) {
            const errorData = await response.json();
            errorMessage = errorData.message || JSON.stringify(errorData);
        } else {
            const text = await response.text();
            if (text) errorMessage = text;
        }
        throw new Error(errorMessage);
    }

    // Nếu ok thì cũng đọc json 1 lần
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
        return await response.json();
    }

    return null;
}

const getHeaders = () => {
    const token = localStorage.getItem("accessToken");
    const headers = {
        'Content-Type': 'application/json'
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
}

export async function post(url, data) {
    const response = await fetch(baseURL + url, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
    });
    return checkResponse(response);
}

export async function get(url) {
    const response = await fetch(baseURL + url, {
        method: "GET",
        headers: getHeaders(),
    });
    return checkResponse(response);
}

export async function del(url) {
    const response = await fetch(baseURL + url, {
        method: 'DELETE',
        headers: getHeaders(),
    });
    return checkResponse(response);
}

export async function patch(url, data) {
    const response = await fetch(baseURL + url, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(data),
    });
    return checkResponse(response);
}

export async function put(url, data) {
    const response = await fetch(baseURL + url, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data),
    });
    return checkResponse(response);
}

export async function postFormData(url, formData) {
    const token = localStorage.getItem("accessToken");
    const headers = {};
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    const response = await fetch(baseURL + url, {
        method: 'POST',
        headers: headers,
        body: formData,
    });
    return checkResponse(response);
}