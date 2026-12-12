import axios from 'axios';

const apiBaseUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:4000/api/v1' : '/api/v1');
export const api = axios.create({ baseURL: apiBaseUrl, withCredentials: true });
api.interceptors.request.use((config) => { const token = localStorage.getItem('marketpulse-token'); if (token && token !== 'cookie-session') config.headers.Authorization = `Bearer ${token}`; return config; });
api.interceptors.response.use((response) => response, (error) => { if (error.response?.status === 401) { localStorage.removeItem('marketpulse-token'); window.dispatchEvent(new Event('marketpulse:logout')); } return Promise.reject(error); });
export const unwrap = (promise) => promise.then(({ data }) => data);

