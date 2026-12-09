import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useUI } from '../../context/UIContext';
import { adminService } from '../../services/admin.service';
import { extractErrorMessage } from '../../services/api';
import type { BreadcrumbItem } from '../../types/user.types';
import { toDateInputValue } from '../../utils/formatters';

export function AdminEditCategoryPage() {
  const navigate = useNavigate();
  const { showToast } = useUI();
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id') || '';

  const [categoryName, setCategoryName] = useState('');
  const [isOffer, setIsOffer] = useState('false');
  const [discountValue, setDiscountValue] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) {
      navigate('/admin/category', { replace: true });
      return;
    }
    let active = true;
    adminService
      .getEditCategory(id)
      .then((res) => {
        if (!active || !res.category) return;
        setCategoryName(res.category.categoryName || '');
        const rawOffer = res.category.offer;
        const offerObj = rawOffer && typeof rawOffer === 'object' ? rawOffer : null;
        const legacyOfferPct = typeof rawOffer === 'number' ? rawOffer : 0;
        setIsOffer(offerObj?.isOffer || legacyOfferPct > 0 ? 'true' : 'false');
        setDiscountValue(
          offerObj?.discountValue
            ? String(offerObj.discountValue)
            : legacyOfferPct > 0
              ? String(legacyOfferPct)
              : '',
        );
        setStartDate(toDateInputValue(offerObj?.startDate ?? res.category.offerStart));
        setEndDate(toDateInputValue(offerObj?.endDate ?? res.category.offerEnd));
        setBreadcrumbs(res.breadcrumbs ?? []);
      })
      .catch(() => {
        if (active) navigate('/admin/category', { replace: true });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!categoryName.trim()) {
      setErrorMsg('Category name is required.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await adminService.editCategory(id, {
        categoryName: categoryName.trim(),
        isOffer,
        discountValue: isOffer === 'true' ? discountValue : undefined,
        startDate: isOffer === 'true' ? startDate : undefined,
        endDate: isOffer === 'true' ? endDate : undefined,
      });
      if (!res.success) {
        setErrorMsg(res.errorMessage || res.message || 'Update failed');
        return;
      }
      showToast('Category updated!', 'success');
      navigate('/admin/category?status=updated');
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Failed to update category'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    const confirm = await Swal.fire({
      title: 'Delete Category?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Delete',
    });
    if (!confirm.isConfirmed) return;

    try {
      await adminService.deleteCategory(id);
      showToast('Category deleted', 'success');
      navigate('/admin/category');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete category'), 'error');
    }
  };

  return (
    <AdminLayout breadcrumbs={breadcrumbs}>
      {loading ? (
        <LoadingSpinner message="Loading category..." />
      ) : (
        <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-10 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Link
                to="/admin/category"
                className="w-10 h-10 flex items-center justify-center bg-gray-100 rounded-full text-gray-500 hover:text-gray-900"
              >
                <i className="fas fa-arrow-left" />
              </Link>
              <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">
                Edit Category
              </h1>
            </div>

            <button
              type="button"
              onClick={() => void handleDelete()}
              className="px-4 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100 cursor-pointer"
            >
              Delete
            </button>
          </div>

          {errorMsg && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-bold">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6 text-sm">
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5">
                Category Name *
              </label>
              <input
                type="text"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                required
                className="w-full border border-gray-200 rounded-xl px-4 py-3 font-semibold"
              />
            </div>

            <div className="p-5 rounded-2xl bg-gray-50 border border-gray-100 space-y-4">
              <h2 className="text-xs font-black uppercase text-gray-500">
                Pricing Strategy
              </h2>
              <select
                value={isOffer}
                onChange={(e) => setIsOffer(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 bg-white font-semibold"
              >
                <option value="false">No Offer</option>
                <option value="true">Activate Offer</option>
              </select>

              {isOffer === 'true' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">
                      Discount (%)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      max={100}
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      className="w-full border rounded-xl px-3 py-2 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full border rounded-xl px-3 py-2 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full border rounded-xl px-3 py-2 bg-white"
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-indigo-600 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Updating...' : 'Update Category'}
            </button>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
