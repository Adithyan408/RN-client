import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useUI } from '../../context/UIContext';
import { adminService } from '../../services/admin.service';
import { extractErrorMessage } from '../../services/api';

export function AdminAddCouponPage() {
  const navigate = useNavigate();
  const { showToast } = useUI();

  const [code, setCode] = useState('');
  const [discount, setDiscount] = useState('');
  const [minPurchase, setMinPurchase] = useState('0');
  const [maxDiscount, setMaxDiscount] = useState('');
  const [start, setStart] = useState('');
  const [expiry, setExpiry] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!code.trim() || !discount || !start || !expiry) {
      setErrorMsg('All required fields must be filled.');
      return;
    }
    if (new Date(expiry) <= new Date(start)) {
      setErrorMsg('Expiry date must be later than start date.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await adminService.addCoupon({
        code: code.trim().toUpperCase(),
        discount,
        start,
        expiry,
        minPurchase: minPurchase || '0',
        maxDiscount: maxDiscount || undefined,
      });
      if (!res.success) {
        setErrorMsg(res.message || 'Could not create coupon');
        return;
      }
      showToast('Coupon created successfully!', 'success');
      navigate('/admin/coupon');
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Error creating coupon'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-10 space-y-6">
        <div className="flex items-center gap-4">
          <Link
            to="/admin/coupon"
            className="w-10 h-10 flex items-center justify-center bg-gray-100 rounded-full text-gray-500 hover:text-gray-900"
          >
            <i className="fas fa-arrow-left" />
          </Link>
          <div>
            <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">
              Generate Coupon
            </h1>
            <p className="text-xs font-bold text-gray-400 uppercase">
              Configure promo discount and validity
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-bold">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 text-sm">
          <div>
            <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5">
              Coupon Code *
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="READ20"
              required
              className="w-full border border-gray-200 rounded-xl px-4 py-3 uppercase font-black"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5">
                Discount (%) *
              </label>
              <input
                type="number"
                min={1}
                max={90}
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                required
                className="w-full border border-gray-200 rounded-xl px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5">
                Min Purchase (₹)
              </label>
              <input
                type="number"
                min={0}
                value={minPurchase}
                onChange={(e) => setMinPurchase(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5">
                Max Discount (₹)
              </label>
              <input
                type="number"
                min={0}
                value={maxDiscount}
                onChange={(e) => setMaxDiscount(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-3"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5">
                Start Date *
              </label>
              <input
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                required
                className="w-full border border-gray-200 rounded-xl px-4 py-3"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1.5">
                Expiry Date *
              </label>
              <input
                type="date"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                required
                className="w-full border border-gray-200 rounded-xl px-4 py-3"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 rounded-2xl bg-indigo-600 text-white font-black text-xs uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Generating...' : 'Generate Coupon'}
          </button>
        </form>
      </div>
    </AdminLayout>
  );
}
