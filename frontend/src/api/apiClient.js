import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'paydost_token';

/**
 * Centralized Axios instance for the PayDost Spring Boot backend.
 * - Local dev: defaults to http://localhost:8080 when VITE_API_BASE_URL is unset.
 * - Docker/Nginx: set VITE_API_BASE_URL="" so requests use relative /api/* paths.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

let onSessionExpired = null;

export function registerSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

// Attach JWT Bearer token on every request if present
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle expired or invalid JWT sessions on protected endpoints
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isAuthEndpoint = requestUrl.includes('/api/auth/');

    if (!isAuthEndpoint && (status === 401 || status === 403)) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      if (typeof onSessionExpired === 'function') {
        onSessionExpired();
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Normalizes backend errors (GlobalExceptionHandler) and network errors
 * into a clean, readable object for UI components.
 */
export function extractApiError(error, fallbackMessage = 'Something went wrong. Please try again.') {
  if (!error.response) {
    if (error.code === 'ECONNABORTED') {
      return {
        isNetworkUncertain: true,
        status: null,
        message: 'The request timed out before a response was received.',
        fieldErrors: {},
      };
    }
    return {
      isNetworkUncertain: true,
      status: null,
      message: 'Unable to reach the PayDost server. Please check your connection.',
      fieldErrors: {},
    };
  }

  const { status, data } = error.response;
  const fieldErrors = data?.errors && typeof data.errors === 'object' ? data.errors : {};

  let message = data?.message || fallbackMessage;
  if (status === 400 && Object.keys(fieldErrors).length > 0 && !data?.message) {
    message = Object.values(fieldErrors)[0];
  }

  return {
    isNetworkUncertain: false,
    status,
    message,
    fieldErrors,
  };
}

export default apiClient;
