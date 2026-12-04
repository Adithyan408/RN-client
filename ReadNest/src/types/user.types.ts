export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface SessionStatusMessage {
  type?: 'success' | 'error' | string;
  message: string;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string | null;
  profileImage?: string | null;
  googleId?: string | null;
  isBlocked?: boolean;
  isAdmin?: boolean;
  referralCode?: string;
  hasPassword?: boolean;
  walletBalance?: number;
  createdAt?: string;
}

export interface Address {
  _id: string;
  addressLabel?: string;
  houseName: string;
  houseNumber?: string;
  street: string;
  post?: string;
  district: string;
  state?: string;
  pincode: string | number;
  phone: string | number;
  altPhone?: string | number | null;
}

export interface CartItem {
  _id: string;
  productId?: string;
  name: string;
  image?: string;
  price: number;
  regularPrice?: number;
  rating?: number;
  quantity: number;
  stock: number;
}

export interface WishlistItem {
  _id: string;
  productName: string;
  productImage?: string[];
  isAvailable: boolean;
  offerPrice: number;
  regularPrice: number;
  discount: number;
  price: number;
}

export interface OrderItem {
  _id: string;
  productId?: string;
  productName: string;
  productImage?: string[] | string;
  product?: {
    _id?: string;
    productImage?: string[];
  };
  status: 'ordered' | 'shipped' | 'delivered' | 'cancelled' | 'returned' | string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  finalAmount?: number;
  returnStatus?: 'none' | 'requested' | 'approved' | 'rejected' | string;
  returnReason?: string;
  adminReturnNote?: string;
}

export interface Order {
  _id: string;
  orderId: string;
  createdAt: string;
  status: string;
  paymentStatus?: string;
  paymentMethod?: string;
  paymentId?: string;
  couponCode?: string | null;
  shippingCharge?: number;
  discount?: number;
  subtotal?: number;
  payableAmount?: number;
  finalPayable?: number;
  total?: number;
  items: OrderItem[];
  address?: Address;
  user?: {
    name?: string;
    email?: string;
  };
  overallStatus?: string;
  hasReturnRequest?: boolean;
}

export interface WalletTransaction {
  _id?: string;
  date: string;
  type: 'credit' | 'debit' | string;
  note: string;
  orderId?: string | null;
  amount: number;
}

export interface WalletData {
  balance: number;
  transactions: WalletTransaction[];
}

export interface CouponOption {
  _id?: string;
  code: string;
  discount: number;
  minPurchase?: number;
  maxDiscount?: number | null;
}
