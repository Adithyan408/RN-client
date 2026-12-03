import { api } from './api';
import type { ApiActionResponse } from '../types/api.types';
import type { Address, BreadcrumbItem, CartItem, User } from '../types/user.types';

export interface CheckoutResponse {
  success: boolean;
  user: User | null;
  cartCount: number;
  breadcrumbs: BreadcrumbItem[];
  cart: CartItem[];
  addresses: Address[];
  selectedAddress: Address | null;
  redirectTo?: string;
}

export interface AddressInputPayload {
  addressId?: string;
  addressLabel?: string;
  houseName: string;
  houseNumber?: string;
  street: string;
  post?: string;
  district: string;
  state?: string;
  pincode: string;
  phone: string;
  altPhone?: string;
}

export const checkoutService = {
  getCheckout: async (): Promise<CheckoutResponse> => {
    const { data } = await api.get<CheckoutResponse>('/checkout');
    return data;
  },

  selectAddress: async (addressId: string): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/checkout/select-address', {
      addressId,
    });
    return data;
  },

  addNewAddress: async (payload: AddressInputPayload): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/checkout/add-address', payload);
    return data;
  },

  saveAddress: async (payload: AddressInputPayload): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/checkout/save-address', payload);
    return data;
  },

  updateQuantity: async (productId: string, quantity: number): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/checkout/update-quantity', {
      productId,
      quantity,
    });
    return data;
  },
};
