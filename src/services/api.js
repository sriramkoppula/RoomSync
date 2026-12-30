import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') || 'http://localhost:5000/api';

export const TOKEN_STORAGE_KEY = 'roomsync_token';
export const ACTIVE_HOUSEHOLD_KEY = 'roomsync_active_household';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Event callback for global 401 unauthorized handling
let unauthorizedHandler = null;
export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

// Attach JWT Authorization header automatically
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Centralized error formatting for 401, 403, 404, 500, and network errors
export const extractApiError = (error) => {
  if (!error) return { message: 'An unexpected error occurred.', status: null, code: 'UNKNOWN' };

  if (error.response) {
    const { status, data } = error.response;
    const serverMessage =
      (typeof data === 'string' && data) ||
      data?.message ||
      data?.error ||
      (Array.isArray(data?.errors) ? data.errors.map((e) => e.msg || e.message).join(', ') : null);

    switch (status) {
      case 400:
        return {
          status,
          code: 'BAD_REQUEST',
          message: serverMessage || 'Invalid request data. Please check your inputs.',
        };
      case 401:
        return {
          status,
          code: 'UNAUTHORIZED',
          message: serverMessage || 'Your session has expired. Please sign in again.',
        };
      case 403:
        return {
          status,
          code: 'FORBIDDEN',
          message: serverMessage || 'You do not have permission to perform this action.',
        };
      case 404:
        return {
          status,
          code: 'NOT_FOUND',
          message: serverMessage || 'The requested resource was not found.',
        };
      case 500:
      default:
        return {
          status,
          code: status >= 500 ? 'SERVER_ERROR' : 'HTTP_ERROR',
          message:
            serverMessage ||
            (status >= 500
              ? 'Server error. Please try again later or verify the backend status.'
              : `Request failed with status ${status}.`),
        };
    }
  }

  if (error.code === 'ECONNABORTED') {
    return {
      status: null,
      code: 'TIMEOUT',
      message: 'The request timed out. Please verify the backend server is responsive.',
    };
  }

  return {
    status: null,
    code: 'NETWORK_ERROR',
    message: `Unable to reach the backend API at ${API_BASE_URL}. Please ensure the server is running.`,
  };
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isAuthEndpoint =
      error.config?.url?.includes('/auth/login') ||
      error.config?.url?.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint && unauthorizedHandler) {
      unauthorizedHandler();
    }

    const formatted = extractApiError(error);
    error.formattedMessage = formatted.message;
    error.statusCode = formatted.status;
    error.errorCode = formatted.code;
    return Promise.reject(error);
  }
);

export const unwrapResponse = (response) => {
  const payload = response?.data;
  if (payload && typeof payload === 'object' && 'data' in payload && payload.data !== undefined) {
    return payload.data;
  }
  return payload;
};

export default api;
