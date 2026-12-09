import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:3000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
});

export const extractErrorMessage = (
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | {
          message?: string;
          errorMessage?: string;
          error?: string;
          status?: string | { message?: string };
        }
      | string
      | undefined;

    if (typeof data === 'string' && data.trim()) {
      return data;
    }
    if (data && typeof data === 'object') {
      if (data.message) return data.message;
      if (data.errorMessage) return data.errorMessage;
      if (data.error) return data.error;
      if (typeof data.status === 'string') return data.status;
      if (data.status && typeof data.status === 'object' && data.status.message) {
        return data.status.message;
      }
    }
    return error.message || fallback;
  }

  if (error instanceof Error) {
    return error.message || fallback;
  }
  return fallback;
};

export const isUnauthorizedError = (error: unknown): boolean => {
  return axios.isAxiosError(error) && error.response?.status === 401;
};
