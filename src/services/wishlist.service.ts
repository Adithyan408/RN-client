import { api } from './api';
import type { ApiActionResponse } from '../types/api.types';
import type { User, WishlistItem } from '../types/user.types';

export interface WishlistResponse {
  success: boolean;
  user: User | null;
  cartCount: number;
  wishlist: WishlistItem[];
}

export const wishlistService = {
  getWishlist: async (): Promise<WishlistResponse> => {
    const { data } = await api.get<WishlistResponse>('/wishlist');
    return data;
  },

  toggleWishlist: async (
    productId: string,
  ): Promise<{ success: boolean; inWishlist?: boolean; message?: string }> => {
    const { data } = await api.post('/wishlist/toggle', { productId });
    return data;
  },

  moveToCart: async (productId: string): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/wishlist/move-to-cart', { productId });
    return data;
  },

  moveAllToCart: async (): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/wishlist/move-all-to-cart');
    return data;
  },

  removeItem: async (productId: string): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/wishlist/remove', { productId });
    return data;
  },

  removeAll: async (): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/wishlist/remove-all');
    return data;
  },
};
