import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useAppDispatch } from '../../app/hooks';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { StatusBanner } from '../../components/common/StatusBanner';
import { MainLayout } from '../../components/layout/MainLayout';
import { useUI } from '../../context/UIContext';
import { setUser } from '../../features/auth/authSlice';
import { setCartCount } from '../../features/cart/cartSlice';
import { extractErrorMessage, isUnauthorizedError } from '../../services/api';
import { cartService } from '../../services/cart.service';
import type { BreadcrumbItem, CartItem } from '../../types/user.types';
import { FALLBACK_BOOK_IMAGE, formatCurrency, resolveImageUrl } from '../../utils/formatters';

export function CartPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { showToast } = useUI();
  const [searchParams] = useSearchParams();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [inactiveCount, setInactiveCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);

  const urlError = searchParams.get('error');

  const fetchCart = useCallback(async () => {
    try {
      const res = await cartService.getCart();
      setCart(res.cart ?? []);
      setBreadcrumbs(res.breadcrumbs ?? []);
      setInactiveCount(res.inactiveCount ?? 0);
      dispatch(setUser(res.user ?? null));
      dispatch(setCartCount((res.cart ?? []).length));
    } catch (err) {
      if (isUnauthorizedError(err)) {
        navigate('/login', { replace: true });
      } else {
        showToast(extractErrorMessage(err, 'Unable to load cart'), 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [dispatch, navigate, showToast]);

  useEffect(() => {
    void Promise.resolve().then(fetchCart);
  }, [fetchCart]);

  const handleQuantityChange = async (productId: string, nextQty: number, stock: number) => {
    if (nextQty < 1) return;
    if (nextQty > stock) {
      showToast(`Only ${stock} items available in stock.`, 'error');
      return;
    }
    if (nextQty > 10) {
      showToast('Maximum 10 units allowed per item.', 'error');
      return;
    }

    try {
      const res = await cartService.updateQuantity(productId, nextQty);
      if (!res.success) {
        showToast(res.message || 'Unable to update quantity', 'error');
        return;
      }
      setCart((prev) =>
        prev.map((item) =>
          item._id === productId ? { ...item, quantity: nextQty } : item,
        ),
      );
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update quantity'), 'error');
    }
  };

  const handleRemove = async (productId: string) => {
    const confirm = await Swal.fire({
      title: 'Remove Item?',
      text: 'Do you want to remove this book from your cart?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Yes, remove',
    });
    if (!confirm.isConfirmed) return;

    try {
      await cartService.removeFromCart(productId);
      const updated = cart.filter((item) => item._id !== productId);
      setCart(updated);
      dispatch(setCartCount(updated.length));
      showToast('Item removed from cart', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to remove item'), 'error');
    }
  };

  const handleProceedToCheckout = async () => {
    try {
      setValidating(true);
      const res = await cartService.validateCart();
      if (res.removedCount > 0) {
        await Swal.fire({
          icon: 'warning',
          title: 'Cart Updated',
          text: `${res.removedCount} unavailable item(s) were removed from your cart.`,
        });
        await fetchCart();
        return;
      }
      navigate('/checkout');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Cart validation failed'), 'error');
    } finally {
      setValidating(false);
    }
  };

  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  return (
    <MainLayout>
      <main className="max-w-7xl mx-auto px-4 py-6 lg:py-10">
        <Breadcrumbs items={breadcrumbs} />

        {urlError === 'payment-expired' && (
          <StatusBanner
            type="error"
            message="Your previous payment session expired. Please review your cart and try again."
          />
        )}
        {urlError === 'out-of-stock-refunded' && (
          <StatusBanner
            type="info"
            message="An item went out of stock during payment; any wallet/payment debit was refunded."
          />
        )}
        {inactiveCount > 0 && (
          <StatusBanner
            type="info"
            message={`${inactiveCount} unavailable item(s) were hidden from active checkout.`}
          />
        )}

        {loading ? (
          <LoadingSpinner message="Loading your cart..." />
        ) : cart.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center shadow-sm border border-gray-100 max-w-xl mx-auto my-8">
            <img
              src="https://cdn-icons-png.flaticon.com/512/2038/2038854.png"
              alt="Empty Cart"
              className="w-28 h-28 mx-auto mb-5 opacity-80"
            />
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Your cart is empty</h2>
            <p className="text-gray-500 text-sm mb-6">
              Discover inspiring reads and add your favorite books to get started.
            </p>
            <Link
              to="/"
              className="inline-block px-6 py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition"
            >
              Browse Books
            </Link>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-8 mt-4">
            <div className="flex-1 min-w-0 space-y-4">
              {cart.map((item) => (
                <div
                  key={item._id}
                  className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 bg-white rounded-2xl p-3.5 sm:p-5 shadow-sm border border-gray-100"
                >
                  <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0">
                    <Link
                      to={`/product?id=${item._id}`}
                      className="w-16 h-24 sm:w-20 sm:h-28 bg-gray-100 rounded-xl overflow-hidden shrink-0"
                    >
                      <img
                        src={resolveImageUrl(item.image, FALLBACK_BOOK_IMAGE)}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/product?id=${item._id}`}
                        className="text-sm sm:text-base font-bold text-gray-900 hover:text-indigo-600 line-clamp-2 break-words"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs sm:text-sm text-gray-500 mt-1">
                        Price: <span className="font-bold text-gray-900">{formatCurrency(item.price)}</span>
                      </p>
                      <p className="text-xs text-emerald-600 font-semibold mt-1">
                        In stock ({item.stock})
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto justify-between sm:justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                    <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden bg-gray-50">
                      <button
                        type="button"
                        disabled={item.quantity <= 1}
                        onClick={() =>
                          void handleQuantityChange(item._id, item.quantity - 1, item.stock)
                        }
                        className="px-3 py-1.5 text-gray-700 hover:bg-gray-200 disabled:opacity-40 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-3 py-1.5 text-sm font-bold text-gray-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= Math.min(item.stock, 10)}
                        onClick={() =>
                          void handleQuantityChange(item._id, item.quantity + 1, item.stock)
                        }
                        className="px-3 py-1.5 text-gray-700 hover:bg-gray-200 disabled:opacity-40 cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <p className="font-bold text-gray-900 min-w-[70px] text-right">
                      {formatCurrency(item.price * item.quantity)}
                    </p>

                    <button
                      type="button"
                      onClick={() => void handleRemove(item._id)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition cursor-pointer"
                      aria-label="Remove item"
                    >
                      <i className="fas fa-trash" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="w-full lg:w-96">
              <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-100 lg:sticky lg:top-[calc(var(--navbar-height,80px)+1rem)]">
                <h2 className="text-lg font-bold text-gray-900 mb-5">Order Summary</h2>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Items ({totalItems})</span>
                    <span className="font-semibold text-gray-900">
                      {formatCurrency(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span className="font-semibold text-gray-900">
                      {formatCurrency(subtotal)}
                    </span>
                  </div>
                  <div className="border-t pt-4 mt-4 flex justify-between text-base font-black text-gray-900">
                    <span>Total</span>
                    <span className="text-indigo-600">{formatCurrency(subtotal)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={validating}
                  onClick={() => void handleProceedToCheckout()}
                  className="w-full mt-6 py-3.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition disabled:opacity-60 cursor-pointer"
                >
                  {validating ? 'Validating Cart...' : 'Proceed to Checkout'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </MainLayout>
  );
}
