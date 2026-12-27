import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('stylehub_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'Something went wrong. Please try again.';
    if (error && typeof error === 'object') {
      error.userMessage = message;
      return Promise.reject(error);
    }
    const wrapped = new Error(message);
    wrapped.userMessage = message;
    return Promise.reject(wrapped);
  }
);

export const getErrorMessage = (err) =>
  err?.userMessage || err?.response?.data?.message || err?.message || 'Unexpected error occurred.';

export default api;
