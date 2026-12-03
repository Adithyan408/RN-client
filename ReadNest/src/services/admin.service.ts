import { API_BASE_URL, api } from './api';
import type {
  AdminBanner,
  AdminBlogDetailsResponse,
  AdminCoupon,
  AdminCustomer,
  AdminDashboardResponse,
  AdminOrdersResponse,
  AdminProductsResponse,
} from '../types/admin.types';
import type { ApiActionResponse } from '../types/api.types';
import type { BlogItem } from '../types/blog.types';
import type { Category, Product } from '../types/book.types';
import type { BreadcrumbItem, Order, SessionStatusMessage } from '../types/user.types';

export const adminService = {
  login: async (payload: { email: string; password: string }): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/admin/login', payload);
    return data;
  },

  logout: async (): Promise<ApiActionResponse> => {
    const { data } = await api.get<ApiActionResponse>('/admin/logout');
    return data;
  },

  getDashboard: async (params?: {
    filter?: string;
    start?: string;
    end?: string;
    page?: number;
  }): Promise<AdminDashboardResponse> => {
    const { data } = await api.get<AdminDashboardResponse>('/admin', { params });
    return data;
  },

  getSalesReportPdfUrl: (params?: { filter?: string; start?: string; end?: string }): string => {
    const query = new URLSearchParams();
    if (params?.filter) query.set('filter', params.filter);
    if (params?.start) query.set('start', params.start);
    if (params?.end) query.set('end', params.end);
    const qs = query.toString();
    return `${API_BASE_URL}/admin/sales-report${qs ? `?${qs}` : ''}`;
  },

  getSalesReportExcelUrl: (params?: { filter?: string; start?: string; end?: string }): string => {
    const query = new URLSearchParams();
    if (params?.filter) query.set('filter', params.filter);
    if (params?.start) query.set('start', params.start);
    if (params?.end) query.set('end', params.end);
    const qs = query.toString();
    return `${API_BASE_URL}/admin/sales-excel${qs ? `?${qs}` : ''}`;
  },

  // Products
  getProducts: async (params?: {
    search?: string;
    category?: string;
    sort?: string;
    offer?: string;
    page?: number;
  }): Promise<AdminProductsResponse> => {
    const { data } = await api.get<AdminProductsResponse>('/admin/products', { params });
    return data;
  },

  getAddProductForm: async (): Promise<{ categories: Category[]; breadcrumbs: BreadcrumbItem[] }> => {
    const { data } = await api.get('/admin/products/addProducts');
    return data;
  },

  addProduct: async (formData: FormData): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/admin/addProducts', formData);
    return data;
  },

  getEditProductForm: async (id: string): Promise<{
    data: Product;
    categories: Category[];
    breadcrumbs: BreadcrumbItem[];
  }> => {
    const { data } = await api.get('/admin/updateProduct', { params: { id } });
    return data;
  },

  updateProduct: async (id: string, formData: FormData): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/admin/updateProduct', formData, {
      params: { id },
    });
    return data;
  },

  listProduct: async (params: {
    id: string;
    page?: number;
    search?: string;
    category?: string;
  }): Promise<ApiActionResponse> => {
    const { data } = await api.get<ApiActionResponse>('/admin/listProduct', { params });
    return data;
  },

  unlistProduct: async (params: {
    id: string;
    page?: number;
    search?: string;
    category?: string;
  }): Promise<ApiActionResponse> => {
    const { data } = await api.get<ApiActionResponse>('/admin/unlistProduct', { params });
    return data;
  },

  deleteProduct: async (id: string): Promise<ApiActionResponse> => {
    const { data } = await api.get<ApiActionResponse>('/admin/deleteProduct', { params: { id } });
    return data;
  },

  // Categories
  getCategories: async (params?: { page?: number; search?: string }): Promise<{
    data: Category[];
    currentPage: number;
    totalPages: number;
    limit: number;
    search?: string;
    breadcrumbs: BreadcrumbItem[];
  }> => {
    const { data } = await api.get('/admin/category', { params });
    return data;
  },

  addCategory: async (payload: {
    categoryName: string;
    isOffer: string;
    discountValue?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/admin/addCategory', payload);
    return data;
  },

  getEditCategory: async (id: string): Promise<{
    category: Category;
    breadcrumbs: BreadcrumbItem[];
  }> => {
    const { data } = await api.get('/admin/editCategory', { params: { id } });
    return data;
  },

  editCategory: async (
    id: string,
    payload: {
      categoryName: string;
      isOffer: string;
      discountValue?: string;
      startDate?: string;
      endDate?: string;
    },
  ): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/admin/editCategory', payload, {
      params: { id },
    });
    return data;
  },

  listCategory: async (id: string, page = 1): Promise<ApiActionResponse> => {
    const { data } = await api.get<ApiActionResponse>('/admin/listCategory', {
      params: { id, page },
    });
    return data;
  },

  unlistCategory: async (id: string, page = 1): Promise<ApiActionResponse> => {
    const { data } = await api.get<ApiActionResponse>('/admin/unlistCategory', {
      params: { id, page },
    });
    return data;
  },

  deleteCategory: async (id: string): Promise<ApiActionResponse> => {
    const { data } = await api.get<ApiActionResponse>('/admin/deleteCategory', { params: { id } });
    return data;
  },

  // Orders
  getOrders: async (params?: {
    search?: string;
    status?: string;
    page?: number;
  }): Promise<AdminOrdersResponse> => {
    const { data } = await api.get<AdminOrdersResponse>('/admin/orders', { params });
    return data;
  },

  getOrderDetails: async (orderId: string): Promise<{
    order: Order;
    breadcrumbs: BreadcrumbItem[];
  }> => {
    const { data } = await api.get(`/admin/orders/${orderId}`);
    return data;
  },

  updateOrderStatus: async (orderId: string, status: string): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>(`/admin/orders/${orderId}/status`, {
      status,
    });
    return data;
  },

  updateOrderItemStatus: async (
    orderId: string,
    itemId: string,
    status: string,
  ): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>(
      `/admin/orders/${orderId}/items/${itemId}/status`,
      { status },
    );
    return data;
  },

  approveReturn: async (orderId: string, itemId: string): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>(
      `/admin/orders/${orderId}/items/${itemId}/approve-return`,
    );
    return data;
  },

  rejectReturn: async (
    orderId: string,
    itemId: string,
    note?: string,
  ): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>(
      `/admin/orders/${orderId}/items/${itemId}/reject-return`,
      { note },
    );
    return data;
  },

  // Customers
  getCustomers: async (params?: { search?: string; page?: number }): Promise<{
    data: AdminCustomer[];
    totalPages: number;
    currentPage: number;
    search?: string;
    breadcrumbs: BreadcrumbItem[];
  }> => {
    const { data } = await api.get('/admin/users', { params });
    return data;
  },

  blockCustomer: async (userId: string): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/admin/users/block', { userId });
    return data;
  },

  unblockCustomer: async (userId: string): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/admin/users/unblock', { userId });
    return data;
  },

  // Coupons
  getCoupons: async (params?: { page?: number; search?: string }): Promise<{
    data: AdminCoupon[];
    totalPages: number;
    currentPage: number;
    status?: string | SessionStatusMessage | null;
    search?: string;
    breadcrumbs: BreadcrumbItem[];
  }> => {
    const { data } = await api.get('/admin/coupon', { params });
    return data;
  },

  addCoupon: async (payload: {
    code: string;
    discount: string;
    start: string;
    expiry: string;
    minPurchase: string;
    maxDiscount?: string;
  }): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/admin/coupon/addCoupon', payload);
    return data;
  },

  updateCoupon: async (payload: {
    id: string;
    code: string;
    discount: string;
    minPurchase: string;
    expiry: string;
    maxDiscount?: string;
    start: string;
  }): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/admin/coupon/updateCoupon', payload);
    return data;
  },

  deleteCoupon: async (id: string): Promise<ApiActionResponse> => {
    const { data } = await api.get<ApiActionResponse>('/admin/coupon/delete', { params: { id } });
    return data;
  },

  // Banners
  getBanners: async (params?: { page?: number; search?: string }): Promise<{
    data: AdminBanner[];
    currentPage: number;
    totalPages: number;
    search?: string;
    breadcrumbs: BreadcrumbItem[];
  }> => {
    const { data } = await api.get('/admin/banner', { params });
    return data;
  },

  addBanner: async (formData: FormData): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/admin/banner/addBanner', formData);
    return data;
  },

  getEditBanner: async (id: string): Promise<{
    data: AdminBanner;
    breadcrumbs: BreadcrumbItem[];
  }> => {
    const { data } = await api.get('/admin/banner/updateBanner', { params: { id } });
    return data;
  },

  updateBanner: async (id: string, formData: FormData): Promise<ApiActionResponse> => {
    const { data } = await api.post<ApiActionResponse>('/admin/banner/updateBanner', formData, {
      params: { id },
    });
    return data;
  },

  deleteBanner: async (id: string): Promise<ApiActionResponse> => {
    const { data } = await api.get<ApiActionResponse>('/admin/deleteBanner', { params: { id } });
    return data;
  },

  // Blogs
  getBlogs: async (): Promise<{ blogs: BlogItem[] }> => {
    const { data } = await api.get('/admin/blogs');
    return data;
  },

  searchBlogs: async (q: string): Promise<{ blogs: BlogItem[] }> => {
    const { data } = await api.get('/admin/blogs/search', { params: { q } });
    return data;
  },

  getBlogDetails: async (id: string): Promise<AdminBlogDetailsResponse> => {
    const { data } = await api.get<AdminBlogDetailsResponse>(`/admin/blogs/${id}`);
    return data;
  },

  toggleBlockBlog: async (
    id: string,
  ): Promise<{ success: boolean; isBlocked?: boolean; message?: string }> => {
    const { data } = await api.patch(`/admin/blogs/block/${id}`);
    return data;
  },

  deleteComment: async (id: string): Promise<ApiActionResponse> => {
    const { data } = await api.delete<ApiActionResponse>(`/admin/blogs/comment/${id}`);
    return data;
  },
};
