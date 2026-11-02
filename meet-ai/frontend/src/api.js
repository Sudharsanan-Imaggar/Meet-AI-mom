import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true
});
export function getError(error) {
  return error?.response?.data?.error || error?.message || 'Something went wrong. Please try again.';
}
export default api;
