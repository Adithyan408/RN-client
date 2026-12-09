import { api } from './api';
import type {
  Category,
  HomeResponse,
  LiveSearchProduct,
  ProductDetailsResponse,
  ProductFilterParams,
} from '../types/book.types';

export const productService = {
  getHomeProducts: async (params: ProductFilterParams = {}): Promise<HomeResponse> => {
    const query = new URLSearchParams();
    if (params.category) query.set('category', params.category);
    if (params.min) query.set('min', params.min);
    if (params.max) query.set('max', params.max);
    if (params.sort) query.set('sort', params.sort);
    if (params.page && params.page > 1) query.set('page', String(params.page));
    if (params.languages && params.languages.length > 0) {
      params.languages.forEach((lang) => query.append('languages', lang));
    }

    const queryString = query.toString();
    const { data } = await api.get<HomeResponse>(queryString ? `/?${queryString}` : '/');
    return data;
  },

  getProductDetails: async (
    id: string,
    query: Record<string, string | undefined> = {},
  ): Promise<ProductDetailsResponse> => {
    const params: Record<string, string> = { id };
    Object.entries(query).forEach(([key, value]) => {
      if (value) params[key] = value;
    });
    const { data } = await api.get<ProductDetailsResponse>('/product', { params });
    return data;
  },

  getProductStatus: async (
    productId: string,
  ): Promise<{ isProductListed: boolean; isCategoryListed: boolean; isOutOfStock: boolean }> => {
    const { data } = await api.get(`/status/${productId}`);
    return data;
  },

  liveSearch: async (q: string): Promise<LiveSearchProduct[]> => {
    const { data } = await api.get<LiveSearchProduct[]>('/live-search', {
      params: { q },
    });
    return Array.isArray(data) ? data : [];
  },

  getCategories: async (): Promise<{ success: boolean; categories: Category[] }> => {
    const { data } = await api.get('/categories');
    return data;
  },
};
