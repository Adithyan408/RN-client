import { api } from './api';
import type { ApiActionResponse } from '../types/api.types';
import type { Address, BreadcrumbItem, CartItem, User } from '../types/user.types';

export interface CartResponse {
  success: boolean;
  user: User | null;
  cartCount: number;
  breadcrumbs: BreadcrumbItem[];
  cart: CartItem[];
  addresses: Address[];
  inactiveCount: number;
}

export const cartService = {
  getCart: async (): Promise<CartResponse> => {
    const { data } = await api.get<CartResponse>('/cart');
    return data;
  },

  addToCart: async (productId: string): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/addcart', { productId });
    return data;
  },

  removeFromCart: async (productId: string): Promise<ApiActionResponse> => {
    const { data } = await api.get<ApiActionResponse>('/remove-from-cart', {
      params: { id: productId },
    });
    return data;
  },

  updateQuantity: async (productId: string, quantity: number): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/update-cart-quantity', {
      productId,
      quantity,
    });
    return data;
  },

  validateCart: async (): Promise<{
    success: boolean;
    unavailableItems: string[];
    removedCount: number;
  }> => {
    const { data } = await api.get('/cart/validate');
    return data;
  },
};
