/* eslint-disable react-refresh/only-export-components */
import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ProtectedUserRoute } from '../components/common/ProtectedRoute';
import { RouteErrorBoundary } from '../components/common/RouteErrorBoundary';

const HomePage = lazy(() => import('../pages/shop/HomePage').then((m) => ({ default: m.HomePage })));
const ProductDetailsPage = lazy(() =>
  import('../pages/shop/ProductDetailsPage').then((m) => ({ default: m.ProductDetailsPage })),
);
const CartPage = lazy(() => import('../pages/shop/CartPage').then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() =>
  import('../pages/shop/CheckoutPage').then((m) => ({ default: m.CheckoutPage })),
);
const PaymentPage = lazy(() =>
  import('../pages/shop/PaymentPage').then((m) => ({ default: m.PaymentPage })),
);
const OrderPlacedPage = lazy(() =>
  import('../pages/shop/OrderPlacedPage').then((m) => ({ default: m.OrderPlacedPage })),
);
const PaymentFailedPage = lazy(() =>
  import('../pages/shop/PaymentFailedPage').then((m) => ({ default: m.PaymentFailedPage })),
);
const NotFoundPage = lazy(() =>
  import('../pages/shop/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);

const LoginPage = lazy(() => import('../pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const SignupPage = lazy(() =>
  import('../pages/auth/SignupPage').then((m) => ({ default: m.SignupPage })),
);
const VerifyOtpPage = lazy(() =>
  import('../pages/auth/VerifyOtpPage').then((m) => ({ default: m.VerifyOtpPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('../pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
);
const ResetPasswordPage = lazy(() =>
  import('../pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
);

const ProfilePage = lazy(() =>
  import('../pages/account/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const AddressPage = lazy(() =>
  import('../pages/account/AddressPage').then((m) => ({ default: m.AddressPage })),
);
const OrdersPage = lazy(() =>
  import('../pages/account/OrdersPage').then((m) => ({ default: m.OrdersPage })),
);
const OrderDetailsPage = lazy(() =>
  import('../pages/account/OrderDetailsPage').then((m) => ({ default: m.OrderDetailsPage })),
);
const WalletPage = lazy(() =>
  import('../pages/account/WalletPage').then((m) => ({ default: m.WalletPage })),
);
const WishlistPage = lazy(() =>
  import('../pages/account/WishlistPage').then((m) => ({ default: m.WishlistPage })),
);

const BlogFeedPage = lazy(() =>
  import('../pages/blog/BlogFeedPage').then((m) => ({ default: m.BlogFeedPage })),
);
const BlogDetailsPage = lazy(() =>
  import('../pages/blog/BlogDetailsPage').then((m) => ({ default: m.BlogDetailsPage })),
);
const CreateBlogPage = lazy(() =>
  import('../pages/blog/CreateBlogPage').then((m) => ({ default: m.CreateBlogPage })),
);
const MyStoriesPage = lazy(() =>
  import('../pages/blog/MyStoriesPage').then((m) => ({ default: m.MyStoriesPage })),
);
const SavedBlogsPage = lazy(() =>
  import('../pages/blog/SavedBlogsPage').then((m) => ({ default: m.SavedBlogsPage })),
);
const BlogInsightsPage = lazy(() =>
  import('../pages/blog/BlogInsightsPage').then((m) => ({ default: m.BlogInsightsPage })),
);

const AdminLoginPage = lazy(() =>
  import('../pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })),
);
const AdminDashboardPage = lazy(() =>
  import('../pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminProductsPage = lazy(() =>
  import('../pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage })),
);
const AdminAddProductPage = lazy(() =>
  import('../pages/admin/AdminAddProductPage').then((m) => ({ default: m.AdminAddProductPage })),
);
const AdminEditProductPage = lazy(() =>
  import('../pages/admin/AdminEditProductPage').then((m) => ({ default: m.AdminEditProductPage })),
);
const AdminCategoriesPage = lazy(() =>
  import('../pages/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage })),
);
const AdminAddCategoryPage = lazy(() =>
  import('../pages/admin/AdminAddCategoryPage').then((m) => ({ default: m.AdminAddCategoryPage })),
);
const AdminEditCategoryPage = lazy(() =>
  import('../pages/admin/AdminEditCategoryPage').then((m) => ({ default: m.AdminEditCategoryPage })),
);
const AdminOrdersPage = lazy(() =>
  import('../pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage })),
);
const AdminOrderDetailsPage = lazy(() =>
  import('../pages/admin/AdminOrderDetailsPage').then((m) => ({ default: m.AdminOrderDetailsPage })),
);
const AdminCustomersPage = lazy(() =>
  import('../pages/admin/AdminCustomersPage').then((m) => ({ default: m.AdminCustomersPage })),
);
const AdminCouponsPage = lazy(() =>
  import('../pages/admin/AdminCouponsPage').then((m) => ({ default: m.AdminCouponsPage })),
);
const AdminAddCouponPage = lazy(() =>
  import('../pages/admin/AdminAddCouponPage').then((m) => ({ default: m.AdminAddCouponPage })),
);
const AdminBannersPage = lazy(() =>
  import('../pages/admin/AdminBannersPage').then((m) => ({ default: m.AdminBannersPage })),
);
const AdminAddBannerPage = lazy(() =>
  import('../pages/admin/AdminAddBannerPage').then((m) => ({ default: m.AdminAddBannerPage })),
);
const AdminEditBannerPage = lazy(() =>
  import('../pages/admin/AdminEditBannerPage').then((m) => ({ default: m.AdminEditBannerPage })),
);
const AdminBlogsPage = lazy(() =>
  import('../pages/admin/AdminBlogsPage').then((m) => ({ default: m.AdminBlogsPage })),
);
const AdminBlogDetailsPage = lazy(() =>
  import('../pages/admin/AdminBlogDetailsPage').then((m) => ({ default: m.AdminBlogDetailsPage })),
);
const AdminErrorPage = lazy(() =>
  import('../pages/admin/AdminErrorPage').then((m) => ({ default: m.AdminErrorPage })),
);

const withSuspense = (element: React.ReactNode) => (
  <Suspense fallback={<LoadingSpinner fullPage />}>{element}</Suspense>
);

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorBoundary />,
    children: [
      // Public & Storefront
  { path: '/', element: withSuspense(<HomePage />) },
  { path: '/product', element: withSuspense(<ProductDetailsPage />) },
  { path: '/login', element: withSuspense(<LoginPage />) },
  { path: '/signup', element: withSuspense(<SignupPage />) },
  { path: '/verify-otp', element: withSuspense(<VerifyOtpPage />) },
  { path: '/forgot-password', element: withSuspense(<ForgotPasswordPage />) },
  { path: '/reset-password', element: withSuspense(<ResetPasswordPage />) },
  { path: '/notfound', element: withSuspense(<NotFoundPage />) },

  // Authenticated User Account & Shopping
  {
    path: '/account',
    element: withSuspense(
      <ProtectedUserRoute>
        <ProfilePage />
      </ProtectedUserRoute>,
    ),
  },
  {
    path: '/address',
    element: withSuspense(
      <ProtectedUserRoute>
        <AddressPage />
      </ProtectedUserRoute>,
    ),
  },
  {
    path: '/orders',
    element: withSuspense(
      <ProtectedUserRoute>
        <OrdersPage />
      </ProtectedUserRoute>,
    ),
  },
  {
    path: '/orders/:orderId',
    element: withSuspense(
      <ProtectedUserRoute>
        <OrderDetailsPage />
      </ProtectedUserRoute>,
    ),
  },
  {
    path: '/wallet',
    element: withSuspense(
      <ProtectedUserRoute>
        <WalletPage />
      </ProtectedUserRoute>,
    ),
  },
  {
    path: '/wishlist',
    element: withSuspense(
      <ProtectedUserRoute>
        <WishlistPage />
      </ProtectedUserRoute>,
    ),
  },
  {
    path: '/cart',
    element: withSuspense(
      <ProtectedUserRoute>
        <CartPage />
      </ProtectedUserRoute>,
    ),
  },
  {
    path: '/checkout',
    element: withSuspense(
      <ProtectedUserRoute>
        <CheckoutPage />
      </ProtectedUserRoute>,
    ),
  },
  {
    path: '/checkout/payment',
    element: withSuspense(
      <ProtectedUserRoute>
        <PaymentPage />
      </ProtectedUserRoute>,
    ),
  },
  {
    path: '/place-order',
    element: withSuspense(
      <ProtectedUserRoute>
        <OrderPlacedPage />
      </ProtectedUserRoute>,
    ),
  },
  {
    path: '/payment-failed',
    element: withSuspense(
      <ProtectedUserRoute>
        <PaymentFailedPage />
      </ProtectedUserRoute>,
    ),
  },

  // Authenticated User Blogs
  {
    path: '/blog',
    element: withSuspense(
      <ProtectedUserRoute>
        <BlogFeedPage />
      </ProtectedUserRoute>,
    ),
  },
  {
    path: '/blogs/:id',
    element: withSuspense(
      <ProtectedUserRoute>
        <BlogDetailsPage />
      </ProtectedUserRoute>,
    ),
  },
  {
    path: '/blog/addBlog',
    element: withSuspense(
      <ProtectedUserRoute>
        <CreateBlogPage />
      </ProtectedUserRoute>,
    ),
  },
  {
    path: '/blog/stories',
    element: withSuspense(
      <ProtectedUserRoute>
        <MyStoriesPage />
      </ProtectedUserRoute>,
    ),
  },
  {
    path: '/blog/library',
    element: withSuspense(
      <ProtectedUserRoute>
        <SavedBlogsPage />
      </ProtectedUserRoute>,
    ),
  },
  {
    path: '/insights',
    element: withSuspense(
      <ProtectedUserRoute>
        <BlogInsightsPage />
      </ProtectedUserRoute>,
    ),
  },

  // Admin Portal
  { path: '/admin/login', element: withSuspense(<AdminLoginPage />) },
  { path: '/admin', element: withSuspense(<AdminDashboardPage />) },
  { path: '/admin/products', element: withSuspense(<AdminProductsPage />) },
  { path: '/admin/products/addProducts', element: withSuspense(<AdminAddProductPage />) },
  { path: '/admin/updateProduct', element: withSuspense(<AdminEditProductPage />) },
  { path: '/admin/category', element: withSuspense(<AdminCategoriesPage />) },
  { path: '/admin/category/addCategory', element: withSuspense(<AdminAddCategoryPage />) },
  { path: '/admin/editCategory', element: withSuspense(<AdminEditCategoryPage />) },
  { path: '/admin/orders', element: withSuspense(<AdminOrdersPage />) },
  { path: '/admin/orders/:orderId', element: withSuspense(<AdminOrderDetailsPage />) },
  { path: '/admin/users', element: withSuspense(<AdminCustomersPage />) },
  { path: '/admin/coupon', element: withSuspense(<AdminCouponsPage />) },
  { path: '/admin/coupon/addCoupon', element: withSuspense(<AdminAddCouponPage />) },
  { path: '/admin/banner', element: withSuspense(<AdminBannersPage />) },
  { path: '/admin/banner/addBanner', element: withSuspense(<AdminAddBannerPage />) },
  { path: '/admin/banner/updateBanner', element: withSuspense(<AdminEditBannerPage />) },
  { path: '/admin/blogs', element: withSuspense(<AdminBlogsPage />) },
  { path: '/admin/blogs/:id', element: withSuspense(<AdminBlogDetailsPage />) },
  { path: '/admin/pageerror', element: withSuspense(<AdminErrorPage />) },
  { path: '/admin/*', element: withSuspense(<AdminErrorPage />) },

      // Global 404 Fallback
      { path: '*', element: withSuspense(<NotFoundPage />) },
    ],
  },
]);
