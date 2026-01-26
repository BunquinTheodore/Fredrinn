import axios from 'axios';

// Create axios instance - uses relative path which works for both:
// - Development: Vite proxy forwards /api to backend
// - Production: Same server serves both frontend and API
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for handling errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export default api;
