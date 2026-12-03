import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAppDispatch } from '../../app/hooks';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Pagination } from '../../components/common/Pagination';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useUI } from '../../context/UIContext';
import { setAdminAuthenticated } from '../../features/auth/authSlice';
import { adminService } from '../../services/admin.service';
import { extractErrorMessage, isUnauthorizedError } from '../../services/api';
import type { BreadcrumbItem, Order } from '../../types/user.types';
import { formatDate } from '../../utils/formatters';

export function AdminOrdersPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { showToast } = useUI();
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('search') || '';
  const statusFilter = searchParams.get('status') || '';
  const currentPage = Number(searchParams.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(search);
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    try {
      const res = await adminService.getOrders({
        search: search || undefined,
        status: statusFilter || undefined,
        page: currentPage,
      });
      setOrders(res.orders ?? []);
      setTotalPages(res.totalPages ?? 1);
      setBreadcrumbs(res.breadcrumbs ?? []);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        dispatch(setAdminAuthenticated(false));
        navigate('/admin/login', { replace: true });
      } else {
        showToast(extractErrorMessage(err, 'Failed to load orders'), 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, currentPage, dispatch, navigate, showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadOrders);
  }, [loadOrders]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    next.delete('page');
    if (searchInput.trim()) next.set('search', searchInput.trim());
    else next.delete('search');
    setSearchParams(next);
  };

  const handleStatusChange = (statusVal: string) => {
    const next = new URLSearchParams(searchParams);
    next.delete('page');
    if (statusVal) next.set('status', statusVal);
    else next.delete('status');
    setSearchParams(next);
  };

  return (
    <AdminLayout breadcrumbs={breadcrumbs}>
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">
              Orders Management
            </h1>
            <p className="text-xs font-bold text-gray-400 uppercase mt-1">
              Track fulfillment, shipping updates, and returns
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Order ID or customer..."
                className="border border-gray-200 rounded-xl px-4 py-2 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold uppercase cursor-pointer"
              >
                Search
              </button>
            </form>

            <select
              value={statusFilter}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold bg-white"
            >
              <option value="">All Statuses</option>
              <option value="processing">Processing</option>
              <option value="partially_cancelled">Partially Cancelled</option>
              <option value="cancelled">Cancelled</option>
              <option value="completed">Completed</option>
            </select>

            {(search || statusFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearchParams({});
                }}
                className="px-3 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold cursor-pointer"
              >
                Clear Filter
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading orders..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-900 text-white text-[10px] font-black uppercase tracking-widest">
                  <th className="px-6 py-4 rounded-l-xl">Order ID</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Items</th>
                  <th className="px-6 py-4">Workflow State</th>
                  <th className="px-6 py-4 text-right rounded-r-xl">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.map((order) => (
                  <tr key={order.orderId} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <p className="font-bold text-gray-900">{order.orderId}</p>
                      <p className="text-xs text-gray-400">{formatDate(order.createdAt)}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-gray-800">{order.user?.name || 'Reader'}</p>
                      <p className="text-xs text-gray-400">{order.user?.email}</p>
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-700">
                      {order.items?.length ?? 0} item(s)
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold uppercase">
                          {order.overallStatus || order.status}
                        </span>
                        {order.hasReturnRequest && (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-black uppercase animate-pulse">
                            Return Requested
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={`/admin/orders/${order.orderId}`}
                        className="inline-block px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={(page) => {
            const next = new URLSearchParams(searchParams);
            next.set('page', String(page));
            setSearchParams(next);
          }}
        />
      </div>
    </AdminLayout>
  );
}
