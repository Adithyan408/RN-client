import { API_BASE_URL, api } from './api';
import type { ApiActionResponse } from '../types/api.types';
import type { User } from '../types/user.types';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  referralCode?: string;
}

export interface VerifyOtpPayload {
  otp: string;
}

export interface ResendOtpPayload {
  name: string;
  email: string;
}

export interface ResetPasswordPayload {
  newPassword: string;
  confirmPassword: string;
}

export const authService = {
  getGoogleAuthUrl: (): string => `${API_BASE_URL}/auth/google`,

  getLoginPageData: async (): Promise<ApiActionResponse & { message?: string | null }> => {
    const { data } = await api.get('/login');
    return data;
  },

  login: async (payload: LoginPayload): Promise<ApiActionResponse> => {
    const { data } = await api.post('/login', payload);
    return data;
  },

  getSignupPageData: async (): Promise<ApiActionResponse & { message?: string | null }> => {
    const { data } = await api.get('/signup');
    return data;
  },

  signup: async (payload: SignupPayload): Promise<ApiActionResponse | string> => {
    const { data } = await api.post('/signup', payload);
    return data;
  },

  getVerifyOtpData: async (
    email: string,
    forgot?: boolean,
  ): Promise<{ email?: string; fromForgotPassword?: boolean }> => {
    const { data } = await api.get('/verify-otp', {
      params: { email, ...(forgot ? { forgot: 'true' } : {}) },
    });
    return data;
  },

  verifySignupOtp: async (payload: VerifyOtpPayload): Promise<ApiActionResponse> => {
    const { data } = await api.post('/verify-otp', payload);
    return data;
  },

  verifyForgotOtp: async (payload: VerifyOtpPayload): Promise<ApiActionResponse> => {
    const { data } = await api.post('/forgot-verify-otp', payload);
    return data;
  },

  resendOtp: async (payload: ResendOtpPayload): Promise<void> => {
    await api.post('/resend-otp', payload);
  },

  sendForgotPasswordEmail: async (email: string): Promise<ApiActionResponse> => {
    const { data } = await api.post('/forgot-password', { email });
    return data;
  },

  resetPassword: async (payload: ResetPasswordPayload): Promise<ApiActionResponse> => {
    const { data } = await api.post('/reset-password', payload);
    return data;
  },

  logout: async (): Promise<ApiActionResponse> => {
    const { data } = await api.get('/logout');
    return data;
  },

  getSessionStatus: async (): Promise<{
    success: boolean;
    user: User | null;
    cartCount: number;
    authenticated: boolean;
  }> => {
    const { data } = await api.get('/auth/session');
    return data;
  },
};
