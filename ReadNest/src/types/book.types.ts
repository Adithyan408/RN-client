import type { BreadcrumbItem, User } from './user.types';

export interface ProductOffer {
  isOffer: boolean;
  discountValue: number;
  startDate?: string;
  endDate?: string;
}

export interface Product {
  _id: string;
  productName: string;
  productNumber?: number | string;
  author?: string;
  authorDescription?: string;
  publisher?: string;
  yearOfPublishing?: number | string;
  pages?: number | string;
  isbnNumber?: string;
  description?: string;
  category: string;
  language?: string;
  regularPrice: number;
  salePrice?: number | null;
  offerPrice?: number | null;
  bestDiscount?: number;
  stock: number;
  rating?: number;
  isListed?: boolean;
  productImage?: string[];
  offer?: ProductOffer | number | null;
  offerStart?: string | null;
  offerEnd?: string | null;
  createdAt?: string;
}

export interface Category {
  _id: string;
  categoryName: string;
  isListed?: boolean;
  offer?: ProductOffer | number | null;
  offerStart?: string | null;
  offerEnd?: string | null;
}

export interface LiveSearchProduct {
  _id: string;
  productName: string;
  author?: string;
  productImage?: string[];
}

export interface ProductFilterParams {
  category?: string;
  languages?: string[];
  min?: string;
  max?: string;
  sort?: string;
  page?: number;
}

export interface HomeResponse {
  success: boolean;
  user: User | null;
  cartCount: number;
  breadcrumbs: BreadcrumbItem[];
  products: Product[];
  totalPages: number;
  currentPage: number;
  categories: Category[];
  selectedCategory: string | null;
  selectedLanguages: string[];
  languages: string[];
  min: string | number | null;
  max: string | number | null;
  baseQuery: string;
  sort: string | null;
  homeBanner: string | null;
  isHome: boolean;
  wishlistProducts: string[];
}

export interface ProductDetailsResponse {
  success: boolean;
  user: User | null;
  cartCount: number;
  breadcrumbs: BreadcrumbItem[];
  product: Product;
  similarProducts: Product[];
  currentPage: number;
  baseQuery: string;
  wishlistProducts: string[];
  isProductListed: boolean;
  isCategoryListed: boolean;
}
