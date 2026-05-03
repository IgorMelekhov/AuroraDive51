import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
const baseURL = API_BASE ? `${API_BASE}/api/` : '/api/';

const instance = axios.create({
    baseURL: baseURL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    }
});

instance.defaults.xsrfCookieName = 'csrftoken';
instance.defaults.xsrfHeaderName = 'X-CSRFToken';

export default instance;