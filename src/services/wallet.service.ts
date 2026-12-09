import { api } from './api';
import type { ApiActionResponse } from '../types/api.types';
import type { User, WalletData } from '../types/user.types';

export interface WalletResponse {
  success: boolean;
  user: User | null;
  cartCount: number;
  wallet: WalletData;
  totalRefunds: number;
  totalSpent: number;
  totalAdded: number;
  currentPage: number;
  totalPages: number;
  razorpayKey?: string;
}

export const walletService = {
  getWallet: async (page = 1): Promise<WalletResponse> => {
    const { data } = await api.get<WalletResponse>('/wallet', { params: { page } });
    return data;
  },

  createRazorpayOrder: async (
    amount: number,
  ): Promise<{
    success: boolean;
    order?: { id: string; amount: number; currency: string };
    message?: string;
  }> => {
    const { data } = await api.post('/wallet/create-razorpay-order', { amount });
    return data;
  },

  verifyRazorpayPayment: async (payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    amount: number;
  }): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/wallet/verify-razorpay-payment', payload);
    return data;
  },

  payWithWallet: async (): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/pay-with-wallet');
    return data;
  },
};
