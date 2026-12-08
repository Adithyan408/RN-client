import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppDispatch } from '../../app/hooks';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { StatusBanner } from '../../components/common/StatusBanner';
import { AccountLayout } from '../../components/layout/AccountLayout';
import { useUI } from '../../context/UIContext';
import { setUser } from '../../features/auth/authSlice';
import { setCartCount } from '../../features/cart/cartSlice';
import { extractErrorMessage } from '../../services/api';
import { orderService } from '../../services/order.service';
import type { Order } from '../../types/user.types';
import { formatDate } from '../../utils/formatters';

export function OrdersPage() {
  const dispatch = useAppDispatch();
  const { showToast } = useUI();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlSearch = searchParams.get('search') ?? '';
  const urlError = searchParams.get('error');

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [orders, setOrders] = useState<Order[]>([]);
  const [noResultsMessage, setNoResultsMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(
    async (query?: string) => {
      try {
        const res = await orderService.getOrders(query || undefined);
        setOrders(res.orders ?? []);
        setNoResultsMessage(res.noResultsMessage ?? null);
        dispatch(setUser(res.user ?? null));
        dispatch(setCartCount(res.cartCount ?? 0));
      } catch (err) {
        showToast(extractErrorMessage(err, 'Failed to load orders'), 'error');
      } finally {
        setLoading(false);
      }
    },
    [dispatch, showToast],
  );

  useEffect(() => {
    void Promise.resolve().then(() => loadOrders(urlSearch));
  }, [urlSearch, loadOrders]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (trimmed) setSearchParams({ search: trimmed });
    else setSearchParams({});
  };

  const isPaymentFailed = (order: Order): boolean =>
    order.paymentStatus?.toLowerCase() === 'failed';

  const getBadgeStyle = (order: Order): string => {
    if (isPaymentFailed(order)) return 'bg-red-100 text-red-700';
    if (order.status === 'cancelled') return 'bg-red-100 text-red-700';
    if (order.status === 'completed') return 'bg-emerald-100 text-emerald-700';
    return 'bg-indigo-100 text-indigo-700';
  };

  return (
    <AccountLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Your Orders</h1>
            <p className="text-sm text-gray-500">Track shipments, returns, and invoices</p>
          </div>

          <form onSubmit={handleSearch} className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by Order ID..."
              className="flex-1 min-w-0 border border-gray-300 rounded-xl px-3.5 py-2 text-sm bg-white focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="shrink-0 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 cursor-pointer"
            >
              Search
            </button>
            {urlSearch && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearchParams({});
                }}
                className="px-3 py-2 rounded-xl bg-gray-200 text-gray-700 text-sm cursor-pointer"
              >
                Clear
              </button>
            )}
          </form>
        </div>

        {urlError === 'retry-expired' && (
          <StatusBanner
            type="error"
            message="Payment retry window has expired for that order."
          />
        )}

        {loading ? (
          <LoadingSpinner message="Loading orders..." />
        ) : orders.length === 0 ? (
          <EmptyState
            iconClass="fas fa-box-open"
            title={noResultsMessage || 'No orders yet'}
            description={
              urlSearch
                ? 'No orders matched that Order ID.'
                : 'Once you purchase books, your orders will appear here.'
            }
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Link
                key={order._id || order.orderId}
                to={`/orders/${order.orderId}`}
                className="block bg-white rounded-2xl p-5 shadow-sm border border-gray-200 hover:border-indigo-300 hover:shadow-md transition"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-gray-400 font-semibold uppercase">Order ID</p>
                    <p className="font-bold text-gray-900">{order.orderId}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Placed on {formatDate(order.createdAt)} • {order.items?.length ?? 0} item(s)
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getBadgeStyle(order)}`}
                    >
                      {isPaymentFailed(order) ? 'Payment Failed (Retry)' : order.status}
                    </span>
                    <i className="fas fa-chevron-right text-gray-400 text-xs" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AccountLayout>
  );
}
