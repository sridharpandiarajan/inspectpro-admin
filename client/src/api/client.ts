import axios, { type AxiosInstance } from 'axios';
import { auth } from '../lib/firebase';

const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000,
});

// Request interceptor: attach Firebase ID token to every request
apiClient.interceptors.request.use(async (config) => {
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: surface friendly error messages
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Server responded with non-2xx
      const status = error.response.status;
      const message = error.response.data?.error || 'Request failed';
      console.error(`API error ${status}:`, message);
    } else if (error.request) {
      // No response received
      console.error('API: no response from server (is it running?)');
    } else {
      console.error('API: request setup failed', error.message);
    }
    return Promise.reject(error);
  }
);

export default apiClient;