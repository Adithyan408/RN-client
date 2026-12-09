import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useAppDispatch } from '../../app/hooks';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { StatusBanner } from '../../components/common/StatusBanner';
import { AccountLayout } from '../../components/layout/AccountLayout';
import { useUI } from '../../context/UIContext';
import { setUser } from '../../features/auth/authSlice';
import { incrementCartCount, setCartCount } from '../../features/cart/cartSlice';
import { extractErrorMessage } from '../../services/api';
import { wishlistService } from '../../services/wishlist.service';
import type { WishlistItem } from '../../types/user.types';
import { FALLBACK_BOOK_IMAGE, formatCurrency, resolveImageUrl } from '../../utils/formatters';

export function WishlistPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { showToast } = useUI();
  const [searchParams] = useSearchParams();

  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  const urlError = searchParams.get('error');

  const loadWishlist = useCallback(async () => {
    try {
      const res = await wishlistService.getWishlist();
      setWishlist(res.wishlist ?? []);
      dispatch(setUser(res.user ?? null));
      dispatch(setCartCount(res.cartCount ?? 0));
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load wishlist'), 'error');
    } finally {
      setLoading(false);
    }
  }, [dispatch, showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadWishlist);
  }, [loadWishlist]);

  const handleMoveToCart = async (productId: string) => {
    try {
      const res = await wishlistService.moveToCart(productId);
      if (res.redirectTo?.includes('error=product-unavailable')) {
        showToast('This product is currently unavailable or out of stock.', 'error');
        return;
      }
      dispatch(incrementCartCount(1));
      showToast('Moved to cart!', 'success');
      navigate('/cart');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to move item to cart'), 'error');
    }
  };

  const handleMoveAll = async () => {
    const confirm = await Swal.fire({
      title: 'Move All to Cart?',
      text: 'Available items in your wishlist will be moved to your cart.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Move All',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await wishlistService.moveAllToCart();
      if (res.redirectTo?.includes('error=product-unavailable')) {
        showToast('Some products were unavailable and could not be moved.', 'error');
        await loadWishlist();
        return;
      }
      navigate('/cart');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to move items to cart'), 'error');
    }
  };

  const handleRemoveSingle = async (productId: string) => {
    const confirm = await Swal.fire({
      title: 'Remove from Wishlist?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Remove',
    });
    if (!confirm.isConfirmed) return;

    try {
      await wishlistService.removeItem(productId);
      setWishlist((prev) => prev.filter((item) => item._id !== productId));
      showToast('Removed from wishlist', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to remove item'), 'error');
    }
  };

  const handleRemoveAll = async () => {
    const confirm = await Swal.fire({
      title: 'Clear Entire Wishlist?',
      text: 'All items will be removed from your wishlist.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Clear All',
    });
    if (!confirm.isConfirmed) return;

    try {
      await wishlistService.removeAll();
      setWishlist([]);
      showToast('Wishlist cleared', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to clear wishlist'), 'error');
    }
  };

  const grandTotal = wishlist.reduce((sum, item) => sum + (item.price || item.offerPrice || item.regularPrice), 0);

  return (
    <AccountLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">My Wishlist</h1>
            <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold">
              {wishlist.length} item(s)
            </span>
          </div>
        </div>

        {urlError === 'product-unavailable' && (
          <StatusBanner type="error" message="Selected product is currently unavailable." />
        )}
        {urlError === 'not-found' && (
          <StatusBanner type="error" message="Product was not found in your wishlist." />
        )}

        {loading ? (
          <LoadingSpinner message="Loading wishlist..." />
        ) : wishlist.length === 0 ? (
          <EmptyState
            iconClass="far fa-heart"
            title="Your wishlist is empty"
            description="Save books you love so you can revisit or buy them anytime."
            action={
              <Link
                to="/"
                className="inline-block px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700"
              >
                Explore Books
              </Link>
            }
          />
        ) : (
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="flex-1 min-w-0 space-y-4">
              {wishlist.map((item) => (
                <div
                  key={item._id}
                  className="item-card bg-white rounded-2xl p-3.5 sm:p-5 border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4"
                >
                  <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0">
                    <Link
                      to={`/product?id=${item._id}`}
                      className="w-16 h-24 sm:w-20 sm:h-28 rounded-xl overflow-hidden bg-gray-100 shrink-0"
                    >
                      <img
                        src={resolveImageUrl(item.productImage?.[0], FALLBACK_BOOK_IMAGE)}
                        alt={item.productName}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/product?id=${item._id}`}
                        className="text-sm sm:text-base font-bold text-gray-900 hover:text-indigo-600 line-clamp-2 break-words"
                      >
                        {item.productName}
                      </Link>

                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        {item.offerPrice > 0 && item.offerPrice < item.regularPrice ? (
                          <>
                            <span className="text-xs text-gray-400 line-through">
                              {formatCurrency(item.regularPrice)}
                            </span>
                            <span className="font-bold text-red-600">
                              {formatCurrency(item.offerPrice)}
                            </span>
                          </>
                        ) : (
                          <span className="font-bold text-gray-900">
                            {formatCurrency(item.regularPrice)}
                          </span>
                        )}
                        {item.discount > 0 && (
                          <span className="text-xs font-bold text-emerald-600">
                            {item.discount}% OFF
                          </span>
                        )}
                      </div>

                      {!item.isAvailable && (
                        <p className="text-xs text-red-600 font-semibold mt-1">
                          Currently Unavailable
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                    <button
                      type="button"
                      disabled={!item.isAvailable}
                      onClick={() => void handleMoveToCart(item._id)}
                      className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Move to Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRemoveSingle(item._id)}
                      className="px-3 py-2 rounded-xl bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="w-full lg:w-80">
              <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm space-y-4 lg:sticky lg:top-[calc(var(--navbar-height,80px)+1rem)]">
                <h2 className="text-lg font-bold text-gray-900">Wishlist Summary</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Total Items</span>
                    <span className="font-bold text-gray-900">{wishlist.length}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Estimated Value</span>
                    <span className="font-bold text-indigo-600">
                      {formatCurrency(grandTotal)}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t space-y-2.5">
                  <button
                    type="button"
                    onClick={() => void handleMoveAll()}
                    className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 cursor-pointer"
                  >
                    Move All to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRemoveAll()}
                    className="w-full py-2.5 rounded-xl bg-red-50 text-red-600 text-sm font-bold hover:bg-red-100 cursor-pointer"
                  >
                    Clear Wishlist
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AccountLayout>
  );
}
