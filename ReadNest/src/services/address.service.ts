import { api } from './api';
import type { ApiActionResponse } from '../types/api.types';
import type { Address, User } from '../types/user.types';
import type { AddressInputPayload } from './checkout.service';

export interface AddressListResponse {
  success: boolean;
  user: User | null;
  cartCount: number;
  addresses: Address[];
}

export const addressService = {
  getAddresses: async (): Promise<AddressListResponse> => {
    const { data } = await api.get<AddressListResponse>('/address');
    return data;
  },

  addAddress: async (
    payload: AddressInputPayload,
  ): Promise<ApiActionResponse & { data?: Address }> => {
    const { data } = await api.post('/address', payload);
    return data;
  },

  getSingleAddress: async (id: string): Promise<{ success: boolean; address?: Address }> => {
    const { data } = await api.get(`/address/${id}`);
    return data;
  },

  updateAddress: async (
    id: string,
    payload: AddressInputPayload,
  ): Promise<ApiActionResponse> => {
    const { data } = await api.put<ApiActionResponse>(`/address/${id}`, payload);
    return data;
  },

  deleteAddress: async (id: string): Promise<ApiActionResponse> => {
    const { data } = await api.delete<ApiActionResponse>(`/address/${id}`);
    return data;
  },

  selectAddress: async (addressId: string): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/address/select', { addressId });
    return data;
  },
};
