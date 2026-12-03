import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useUI } from '../../context/UIContext';
import { adminService } from '../../services/admin.service';
import { extractErrorMessage } from '../../services/api';

export function AdminAddCategoryPage() {
  const navigate = useNavigate();
  const { showToast } = useUI();

  const [categoryName, setCategoryName] = useState('');
  const [isOffer, setIsOffer] = useState('false');
  const [discountValue, setDiscountValue] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!categoryName.trim()) {
      setErrorMsg('Category name is required.');
      return;
    }

    if (isOffer === 'true') {
      const d = Number(discountValue);
      if (!discountValue || Number.isNaN(d) || d <= 0 || d > 100) {
        setErrorMsg('Discount value must be between 1 and 100.');
        return;
      }
      if (!startDate || !endDate || new Date(endDate) < new Date(startDate)) {
        setErrorMsg('Please select valid offer start and end dates.');
        return;
      }
    }

    try {
      setSubmitting(true);
      const res = await adminService.addCategory({
        categoryName: categoryName.trim(),
        isOffer,
        discountValue: isOffer === 'true' ? discountValue : undefined,
        startDate: isOffer === 'true' ? startDate : undefined,
        endDate: isOffer === 'true' ? endDate : undefined,
      });
      if (!res.success) {
        setErrorMsg(res.errorMessage || res.message || 'Category already exists.');
        return;
      }
      showToast('Category created!', 'success');
      navigate('/admin/category?status=added');
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Failed to create category'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-10 space-y-6">
        <div className="flex items-center gap-4">
          <Link
            to="/admin/category"
            className="w-10 h-10 flex items-center justify-center bg-gray-100 rounded-full text-gray-500 hover:text-gray-900"
          >
            <i className="fas fa-arrow-left" />
          </Link>
          <div>
            <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">
              Add Category
            </h1>
            <p className="text-xs font-bold text-gray-400 uppercase">
              Create a new book genre and optional offer
            </p>
          </div>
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
              placeholder="e.g. Science Fiction"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 font-semibold"
            />
          </div>

          <div className="p-5 rounded-2xl bg-gray-50 border border-gray-100 space-y-4">
            <h2 className="text-xs font-black uppercase text-gray-500">
              Category Discount Offer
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

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                setCategoryName('');
                setIsOffer('false');
                setDiscountValue('');
                setStartDate('');
                setEndDate('');
                setErrorMsg('');
              }}
              className="px-5 py-3 rounded-2xl border border-gray-200 text-xs font-bold uppercase cursor-pointer"
            >
              Reset
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-3 rounded-2xl bg-indigo-600 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Creating...' : 'Create Category'}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}
