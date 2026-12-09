import { api } from './api';
import type { ApiActionResponse } from '../types/api.types';
import type { SessionStatusMessage, User } from '../types/user.types';

export interface ProfileResponse {
  success: boolean;
  user: User | null;
  cartCount: number;
  message?: string | null;
  status?: string | SessionStatusMessage | null;
}

export const profileService = {
  getProfile: async (): Promise<ProfileResponse> => {
    const { data } = await api.get<ProfileResponse>('/account');
    return data;
  },

  updateProfile: async (payload: {
    firstName: string;
    lastName: string;
    phone: string;
  }): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/account/update-profile', payload);
    return data;
  },

  requestEmailUpdateOtp: async (email: string): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/account/email-update', { email });
    return data;
  },

  verifyEmailUpdateOtp: async (otp: string): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/account/verify-email-update', { otp });
    return data;
  },

  requestSetPasswordOtp: async (email: string): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/account/set-password', { email });
    return data;
  },

  verifyAndSetPassword: async (payload: {
    email: string;
    otp: string;
    password: string;
    confirmPassword: string;
  }): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/account/verifypassword', payload);
    return data;
  },

  changePassword: async (payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/account/change-password', payload);
    return data;
  },

  uploadProfileImage: async (file: File): Promise<ApiActionResponse> => {
    const formData = new FormData();
    formData.append('profileImage', file);
    const { data } = await api.post<ApiActionResponse>('/account/profile-image', formData);
    return data;
  },

  deleteProfileImage: async (): Promise<ApiActionResponse> => {
    const { data } = await api.get<ApiActionResponse>('/account/delete-profile-image');
    return data;
  },
};
