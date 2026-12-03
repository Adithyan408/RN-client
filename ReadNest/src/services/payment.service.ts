import { api } from './api';
import type { ApiActionResponse } from '../types/api.types';
import type {
  Address,
  BreadcrumbItem,
  CartItem,
  CouponOption,
  User,
} from '../types/user.types';

export interface PaymentPageResponse {
  success: boolean;
  user: User | null;
  cartCount: number;
  breadcrumbs: BreadcrumbItem[];
  addresses: Address[];
  selectedAddress: Address | null;
  cart: CartItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  shippingCharge: number;
  payableAmount: number;
  coupons: CouponOption[];
  walletBalance: number;
  isWalletUsable: boolean;
  razorpayOrderId?: string;
  appliedCoupon?: string;
  selectedPaymentMethod?: string;
  razorpayKey?: string;
  redirectTo?: string;
}

export interface PlaceOrderResponse {
  success: boolean;
  user: User | null;
  cartCount: number;
  selectedAddress?: Address;
  totalAmount?: number;
  orderId?: string;
  redirectTo?: string;
}

export interface PaymentFailedResponse {
  success: boolean;
  reason?: string;
  retryUrl?: string;
  retryExpired?: boolean;
  payableAmount?: number;
}

export const paymentService = {
  getPaymentPage: async (params?: {
    retry?: string;
    orderId?: string;
  }): Promise<PaymentPageResponse> => {
    const { data } = await api.get<PaymentPageResponse>('/checkout/payment', { params });
    return data;
  },

  applyCoupon: async (
    coupon: string,
  ): Promise<{ success: boolean; discount?: number; finalAmount?: number; message?: string }> => {
    const { data } = await api.post('/apply-coupon', { coupon });
    return data;
  },

  removeCoupon: async (): Promise<{
    success: boolean;
    payableAmount?: number;
    discount?: number;
    message?: string;
  }> => {
    const { data } = await api.post('/remove-coupon');
    return data;
  },

  savePaymentMethod: async (method: string): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/save-payment-method', { method });
    return data;
  },

  createRazorpayOrder: async (): Promise<{
    success: boolean;
    order?: { id: string; amount: number; currency: string };
    message?: string;
  }> => {
    const { data } = await api.post('/create-razorpay-order');
    return data;
  },

  verifyRazorpayPayment: async (payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/verify-razorpay-payment', payload);
    return data;
  },

  placeOrder: async (paymentMode: string): Promise<PlaceOrderResponse> => {
    const { data } = await api.post<PlaceOrderResponse>('/place-order', { paymentMode });
    return data;
  },

  getPlaceOrderSummary: async (payment?: string): Promise<PlaceOrderResponse> => {
    const { data } = await api.get<PlaceOrderResponse>('/place-order', {
      params: payment ? { payment } : undefined,
    });
    return data;
  },

  getPaymentFailed: async (reason?: string): Promise<PaymentFailedResponse> => {
    const { data } = await api.get<PaymentFailedResponse>('/payment-failed', {
      params: reason ? { reason } : undefined,
    });
    return data;
  },

  retryPayment: async (
    attemptId: string,
  ): Promise<{
    success: boolean;
    razorpayOrderId?: string;
    amount?: number;
    currency?: string;
    message?: string;
  }> => {
    const { data } = await api.post(`/payment/retry/${attemptId}`);
    return data;
  },

  verifyRetryPayment: async (payload: {
    attemptId: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }): Promise<{ success: boolean; orderId?: string; message?: string }> => {
    const { data } = await api.post('/payment/retry-verify', payload);
    return data;
  },
};
