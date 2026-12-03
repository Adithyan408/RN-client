import type { BlogComment, BlogItem } from './blog.types';
import type { Category, Product } from './book.types';
import type { BreadcrumbItem, Order } from './user.types';

export interface TopProductStat {
  name: string;
  sold: number;
}

export interface TopCategoryStat {
  name: string;
  sold: number;
}

export interface SalesRow {
  username: string;
  product: string;
  quantity: number;
  date: string;
  amount: number;
}

export interface AdminDashboardResponse {
  success: boolean;
  breadcrumbs: BreadcrumbItem[];
  totalCustomers: number;
  lifetime: {
    totalOrders: number;
    totalSales: number;
    totalDiscount: number;
  };
  filtered: {
    ordersCount: number;
    orderAmount: number;
    discountAmount: number;
    netSales: number;
  };
  filter?: string;
  start?: string;
  end?: string;
  chartLabels: string[];
  chartValues: number[];
  topProducts: TopProductStat[];
  topCategories: TopCategoryStat[];
  topPaymentMethod?: {
    method: string;
    count: number;
  } | null;
  salesRows: SalesRow[];
  pagination: {
    current: number;
    total: number;
    limit: number;
  };
}

export interface AdminCustomer {
  _id: string;
  name: string;
  email: string;
  walletBalance?: number;
  isBlocked: boolean;
}

export interface AdminCoupon {
  _id: string;
  code: string;
  discount: number;
  minPurchase: number;
  maxDiscount: number | null;
  start: string;
  expiry: string;
  isUsed?: boolean;
  type?: string;
}

export interface AdminBanner {
  _id: string;
  title: string;
  bannerImage: string;
  status: 'ACTIVE' | 'INACTIVE' | string;
  startDate: string;
  endDate: string;
}

export interface AdminProductsResponse {
  success: boolean;
  breadcrumbs: BreadcrumbItem[];
  data: Product[];
  categories: Category[];
  search?: string;
  category?: string;
  currentPage: number;
  totalPages: number;
  offer?: string;
  sort?: string;
}

export interface AdminOrdersResponse {
  success: boolean;
  breadcrumbs: BreadcrumbItem[];
  orders: Order[];
  currentPage: number;
  totalPages: number;
  search?: string;
  statusFilter?: string;
}

export interface AdminBlogDetailsResponse {
  success: boolean;
  blog: BlogItem;
  comments: BlogComment[];
  likeCount: number;
}
