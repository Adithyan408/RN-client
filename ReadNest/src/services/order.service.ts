import { API_BASE_URL, api } from './api';
import type { ApiActionResponse } from '../types/api.types';
import type { Address, Order, User } from '../types/user.types';

export interface OrdersListResponse {
  success: boolean;
  user: User | null;
  cartCount: number;
  orders: Order[];
  search?: string;
  noResultsMessage?: string | null;
}

export interface OrderDetailsResponse {
  success: boolean;
  user: User | null;
  cartCount: number;
  order: Order;
  selectedAddress?: Address;
  isInvoiceAvailable: boolean;
  canCancelIndividually: boolean;
  isRetryEligible: boolean;
}

export const orderService = {
  getOrders: async (search?: string): Promise<OrdersListResponse> => {
    const { data } = await api.get<OrdersListResponse>('/orders', {
      params: search ? { search } : undefined,
    });
    return data;
  },

  getOrderDetails: async (orderId: string): Promise<OrderDetailsResponse> => {
    const { data } = await api.get<OrderDetailsResponse>(`/orders/${orderId}`);
    return data;
  },

  getInvoiceDownloadUrl: (orderId: string): string =>
    `${API_BASE_URL}/orders/${orderId}/invoice`,

  cancelItem: async (
    orderId: string,
    itemId: string,
  ): Promise<ApiActionResponse & { reason?: string }> => {
    const { data } = await api.post(`/orders/${orderId}/items/${itemId}/cancel`);
    return data;
  },

  cancelFullOrder: async (orderId: string): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>(`/orders/${orderId}/cancel`);
    return data;
  },

  returnItem: async (
    orderId: string,
    itemId: string,
    returnReason: string,
  ): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>(
      `/orders/${orderId}/items/${itemId}/return`,
      { returnReason },
    );
    return data;
  },
};
