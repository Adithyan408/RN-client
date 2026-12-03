import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useAppDispatch } from '../../app/hooks';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Pagination } from '../../components/common/Pagination';
import { StatusBanner } from '../../components/common/StatusBanner';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useUI } from '../../context/UIContext';
import { setAdminAuthenticated } from '../../features/auth/authSlice';
import { adminService } from '../../services/admin.service';
import { extractErrorMessage, isUnauthorizedError } from '../../services/api';
import type { AdminCoupon } from '../../types/admin.types';
import type { BreadcrumbItem } from '../../types/user.types';
import { formatCurrency, formatDate, toDateInputValue } from '../../utils/formatters';

export function AdminCouponsPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { showToast } = useUI();
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('search') || '';
  const currentPage = Number(searchParams.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(search);
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const [editingCoupon, setEditingCoupon] = useState<AdminCoupon | null>(null);
  const [editCode, setEditCode] = useState('');
  const [editDiscount, setEditDiscount] = useState('');
  const [editMinPurchase, setEditMinPurchase] = useState('');
  const [editMaxDiscount, setEditMaxDiscount] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editExpiry, setEditExpiry] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadCoupons = useCallback(async () => {
    try {
      const res = await adminService.getCoupons({
        page: currentPage,
        search: search || undefined,
      });
      setCoupons(res.data ?? []);
      setTotalPages(res.totalPages ?? 1);
      setBreadcrumbs(res.breadcrumbs ?? []);
      if (res.status) {
        if (typeof res.status === 'object') {
          setStatusMessage({
            type: res.status.type === 'error' ? 'error' : 'success',
            message: res.status.message,
          });
        } else {
          setStatusMessage({ type: 'success', message: res.status });
        }
      }
    } catch (err) {
      if (isUnauthorizedError(err)) {
        dispatch(setAdminAuthenticated(false));
        navigate('/admin/login', { replace: true });
      } else {
        showToast(extractErrorMessage(err, 'Failed to load coupons'), 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [currentPage, search, dispatch, navigate, showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadCoupons);
  }, [loadCoupons]);

  const openEditModal = (coupon: AdminCoupon) => {
    setEditingCoupon(coupon);
    setEditCode(coupon.code);
    setEditDiscount(String(coupon.discount));
    setEditMinPurchase(String(coupon.minPurchase ?? 0));
    setEditMaxDiscount(coupon.maxDiscount ? String(coupon.maxDiscount) : '');
    setEditStart(toDateInputValue(coupon.start));
    setEditExpiry(toDateInputValue(coupon.expiry));
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingCoupon) return;
    if (new Date(editExpiry) <= new Date(editStart)) {
      showToast('Expiry date must be later than start date.', 'error');
      return;
    }

    try {
      setSavingEdit(true);
      const res = await adminService.updateCoupon({
        id: editingCoupon._id,
        code: editCode.trim().toUpperCase(),
        discount: editDiscount,
        minPurchase: editMinPurchase || '0',
        maxDiscount: editMaxDiscount || undefined,
        start: editStart,
        expiry: editExpiry,
      });
      if (!res.success) {
        showToast(res.message || 'Could not update coupon', 'error');
        return;
      }
      setEditingCoupon(null);
      showToast(res.message || 'Coupon updated successfully', 'success');
      await loadCoupons();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update coupon'), 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string) => {
    const confirm = await Swal.fire({
      title: 'Delete Coupon?',
      text: 'This voucher will be removed permanently.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Delete',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await adminService.deleteCoupon(id);
      if (!res.success) {
        showToast(res.message || 'Failed to delete coupon', 'error');
        return;
      }
      showToast(res.message || 'Coupon deleted successfully', 'success');
      await loadCoupons();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete coupon'), 'error');
    }
  };

  return (
    <AdminLayout breadcrumbs={breadcrumbs}>
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">
              Vouchers &amp; Coupons
            </h1>
            <p className="text-xs font-bold text-gray-400 uppercase mt-1">
              Create and manage promotional discounts
            </p>
          </div>

          <Link
            to="/admin/coupon/addCoupon"
            className="px-5 py-3 rounded-2xl bg-indigo-600 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition text-center"
          >
            + Add Coupon
          </Link>
        </div>

        {statusMessage && (
          <StatusBanner
            type={statusMessage.type}
            message={statusMessage.message}
            onDismiss={() => setStatusMessage(null)}
          />
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const next = new URLSearchParams();
            if (searchInput.trim()) next.set('search', searchInput.trim());
            setSearchParams(next);
          }}
          className="flex gap-2 max-w-md"
        >
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search coupon code..."
            className="flex-1 border border-gray-200 rounded-xl px-4 py-2 text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-bold uppercase cursor-pointer"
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
              className="px-3 py-2 rounded-xl bg-gray-100 text-xs font-bold cursor-pointer"
            >
              Clear
            </button>
          )}
        </form>

        {loading ? (
          <LoadingSpinner message="Loading coupons..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-900 text-white text-[10px] font-black uppercase tracking-widest">
                  <th className="px-6 py-4 rounded-l-xl">Code</th>
                  <th className="px-6 py-4">Discount</th>
                  <th className="px-6 py-4">Min Purchase</th>
                  <th className="px-6 py-4">Expiration</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right rounded-r-xl">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {coupons.map((coupon) => (
                  <tr key={coupon._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-black text-indigo-600">{coupon.code}</td>
                    <td className="px-6 py-4 font-bold text-gray-800">{coupon.discount}%</td>
                    <td className="px-6 py-4 text-gray-600">
                      {formatCurrency(coupon.minPurchase ?? 0)}
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-500">
                      {formatDate(coupon.expiry)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          coupon.isUsed
                            ? 'bg-gray-100 text-gray-600'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {coupon.isUsed ? 'USED' : 'ACTIVE'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(coupon)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-600 text-xs font-bold hover:bg-indigo-100 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(coupon._id)}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100 cursor-pointer"
                      >
                        Delete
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

      {editingCoupon && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900">Edit Coupon</h3>
              <button
                type="button"
                onClick={() => setEditingCoupon(null)}
                className="text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <i className="fas fa-times" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">Code</label>
                <input
                  type="text"
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value.toUpperCase())}
                  required
                  className="w-full border rounded-xl px-3 py-2 uppercase font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">
                    Discount (%)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={editDiscount}
                    onChange={(e) => setEditDiscount(e.target.value)}
                    required
                    className="w-full border rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">
                    Max Discount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editMaxDiscount}
                    onChange={(e) => setEditMaxDiscount(e.target.value)}
                    className="w-full border rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">
                  Minimum Purchase (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editMinPurchase}
                  onChange={(e) => setEditMinPurchase(e.target.value)}
                  required
                  className="w-full border rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={editStart}
                    onChange={(e) => setEditStart(e.target.value)}
                    required
                    className="w-full border rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={editExpiry}
                    onChange={(e) => setEditExpiry(e.target.value)}
                    required
                    className="w-full border rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCoupon(null)}
                  className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  {savingEdit ? 'Saving...' : 'Update Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
