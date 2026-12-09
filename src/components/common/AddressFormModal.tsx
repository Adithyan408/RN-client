import { useState, type FormEvent } from 'react';
import type { AddressInputPayload } from '../../services/checkout.service';
import type { Address } from '../../types/user.types';
import { KERALA_DISTRICTS } from '../../utils/districts';

interface AddressFormModalProps {
  isOpen: boolean;
  title: string;
  initialAddress?: Address | null;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (payload: AddressInputPayload) => Promise<void>;
}

const buildInitialForm = (initialAddress?: Address | null): AddressInputPayload => {
  if (!initialAddress) {
    return {
      addressLabel: '',
      houseName: '',
      houseNumber: '',
      street: '',
      post: '',
      district: '',
      state: 'Kerala',
      pincode: '',
      phone: '',
      altPhone: '',
    };
  }
  return {
    addressId: initialAddress._id,
    addressLabel: initialAddress.addressLabel ?? '',
    houseName: initialAddress.houseName ?? '',
    houseNumber: initialAddress.houseNumber ?? '',
    street: initialAddress.street ?? '',
    post: initialAddress.post ?? '',
    district: initialAddress.district ?? '',
    state: initialAddress.state ?? 'Kerala',
    pincode: String(initialAddress.pincode ?? ''),
    phone: String(initialAddress.phone ?? ''),
    altPhone: initialAddress.altPhone ? String(initialAddress.altPhone) : '',
  };
};

function AddressFormModalContent({
  title,
  initialAddress,
  submitting = false,
  onClose,
  onSubmit,
}: Omit<AddressFormModalProps, 'isOpen'>) {
  const [form, setForm] = useState<AddressInputPayload>(() => buildInitialForm(initialAddress));
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.houseName.trim() || !form.street.trim() || !form.district.trim()) {
      setError('House Name, Street, and District are required.');
      return;
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      setError('Please enter a valid 6-digit pincode.');
      return;
    }
    if (!/^\d{10}$/.test(form.phone.trim())) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (form.altPhone && form.altPhone.trim() !== '' && !/^\d{10}$/.test(form.altPhone.trim())) {
      setError('Alternate phone number must be 10 digits.');
      return;
    }
    setError(null);
    await onSubmit(form);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <h3 className="text-lg font-bold text-gray-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 cursor-pointer"
          >
            <i className="fas fa-times text-lg" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Address Label (Home / Work)
              </label>
              <input
                type="text"
                value={form.addressLabel}
                onChange={(e) => setForm({ ...form, addressLabel: e.target.value })}
                placeholder="e.g. Home"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                House Name *
              </label>
              <input
                type="text"
                value={form.houseName}
                onChange={(e) => setForm({ ...form, houseName: e.target.value })}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                House Number
              </label>
              <input
                type="text"
                value={form.houseNumber}
                onChange={(e) => setForm({ ...form, houseNumber: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Street *
              </label>
              <input
                type="text"
                value={form.street}
                onChange={(e) => setForm({ ...form, street: e.target.value })}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Post</label>
              <input
                type="text"
                value={form.post}
                onChange={(e) => setForm({ ...form, post: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                District *
              </label>
              <select
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-indigo-500"
              >
                <option value="">Select District</option>
                {KERALA_DISTRICTS.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">State</label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Pincode *
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Phone *
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Alternate Phone
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={form.altPhone}
                onChange={(e) => setForm({ ...form, altPhone: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Address'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AddressFormModal({ isOpen, ...props }: AddressFormModalProps) {
  if (!isOpen) return null;
  return (
    <AddressFormModalContent
      key={props.initialAddress?._id ?? 'new'}
      {...props}
    />
  );
}
