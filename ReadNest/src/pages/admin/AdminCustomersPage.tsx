import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useAppDispatch } from '../../app/hooks';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Pagination } from '../../components/common/Pagination';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useUI } from '../../context/UIContext';
import { setAdminAuthenticated } from '../../features/auth/authSlice';
import { adminService } from '../../services/admin.service';
import { extractErrorMessage, isUnauthorizedError } from '../../services/api';
import type { AdminCustomer } from '../../types/admin.types';
import type { BreadcrumbItem } from '../../types/user.types';
import { formatCurrency } from '../../utils/formatters';

export function AdminCustomersPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { showToast } = useUI();
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('search') || '';
  const currentPage = Number(searchParams.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(search);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCustomers = useCallback(async () => {
    try {
      const res = await adminService.getCustomers({
        search: search || undefined,
        page: currentPage,
      });
      setCustomers(res.data ?? []);
      setTotalPages(res.totalPages ?? 1);
      setBreadcrumbs(res.breadcrumbs ?? []);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        dispatch(setAdminAuthenticated(false));
        navigate('/admin/login', { replace: true });
      } else {
        showToast(extractErrorMessage(err, 'Failed to load customers'), 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [search, currentPage, dispatch, navigate, showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadCustomers);
  }, [loadCustomers]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (searchInput.trim()) next.set('search', searchInput.trim());
    setSearchParams(next);
  };

  const handleToggleBlock = async (customer: AdminCustomer) => {
    const action = customer.isBlocked ? 'unblock' : 'block';
    const confirm = await Swal.fire({
      title: `${action === 'block' ? 'Block' : 'Unblock'} Customer?`,
      text: `Are you sure you want to ${action} ${customer.name}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: action === 'block' ? '#ef4444' : '#10b981',
      confirmButtonText: action === 'block' ? 'Yes, Block' : 'Yes, Unblock',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res =
        action === 'block'
          ? await adminService.blockCustomer(customer._id)
          : await adminService.unblockCustomer(customer._id);
      if (res.success) {
        setCustomers((prev) =>
          prev.map((item) =>
            item._id === customer._id
              ? { ...item, isBlocked: action === 'block' }
              : item,
          ),
        );
        showToast(`Customer ${action}ed`, 'success');
      }
    } catch (err) {
      showToast(extractErrorMessage(err, `Failed to ${action} customer`), 'error');
    }
  };

  return (
    <AdminLayout breadcrumbs={breadcrumbs}>
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">
              Customers
            </h1>
            <p className="text-xs font-bold text-gray-400 uppercase mt-1">
              Manage reader accounts and access permissions
            </p>
          </div>

          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name or email..."
              className="border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold uppercase cursor-pointer"
            >
              Search
            </button>
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearchParams({});
                }}
                className="px-3 py-2 rounded-xl bg-gray-100 text-gray-700 text-xs font-bold cursor-pointer"
              >
                Clear
              </button>
            )}
          </form>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading customers..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-900 text-white text-[10px] font-black uppercase tracking-widest">
                  <th className="px-6 py-4 rounded-l-xl">Customer</th>
                  <th className="px-6 py-4">Wallet Balance</th>
                  <th className="px-6 py-4">Access Status</th>
                  <th className="px-6 py-4 text-right rounded-r-xl">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {customers.map((c) => (
                  <tr key={c._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-black flex items-center justify-center text-xs">
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">{c.name}</p>
                          <p className="text-xs text-gray-500">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-800">
                      {formatCurrency(c.walletBalance ?? 0)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          c.isBlocked
                            ? 'bg-red-100 text-red-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {c.isBlocked ? 'Blocked' : 'Active'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => void handleToggleBlock(c)}
                        className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                          c.isBlocked
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white'
                            : 'bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white'
                        }`}
                      >
                        {c.isBlocked ? 'Unblock' : 'Block'}
                      </button>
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
