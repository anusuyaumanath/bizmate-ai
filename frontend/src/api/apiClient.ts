export const API_URL = "https://bizmate-ai-backend.onrender.com/api";
export const getAuthToken = () => localStorage.getItem('bizmate_token');
export const setAuthToken = (token: string) => localStorage.setItem('bizmate_token', token);
export const removeAuthToken = () => localStorage.removeItem('bizmate_token');

export const fetchApi = async (endpoint: string, options: RequestInit = {}) => {
  const token = getAuthToken();
  
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'Something went wrong');
  }

  // Handle empty responses (like from DELETE)
  const text = await response.text();
  return text ? JSON.parse(text) : {};
};
