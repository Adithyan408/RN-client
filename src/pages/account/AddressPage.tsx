import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { useAppDispatch } from '../../app/hooks';
import { AddressFormModal } from '../../components/common/AddressFormModal';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { AccountLayout } from '../../components/layout/AccountLayout';
import { useUI } from '../../context/UIContext';
import { setUser } from '../../features/auth/authSlice';
import { setCartCount } from '../../features/cart/cartSlice';
import { addressService } from '../../services/address.service';
import { extractErrorMessage } from '../../services/api';
import type { AddressInputPayload } from '../../services/checkout.service';
import type { Address } from '../../types/user.types';

export function AddressPage() {
  const dispatch = useAppDispatch();
  const { showToast } = useUI();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadAddresses = useCallback(async () => {
    try {
      const res = await addressService.getAddresses();
      setAddresses(res.addresses ?? []);
      dispatch(setUser(res.user ?? null));
      dispatch(setCartCount(res.cartCount ?? 0));
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load addresses'), 'error');
    } finally {
      setLoading(false);
    }
  }, [dispatch, showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadAddresses);
  }, [loadAddresses]);

  const handleSave = async (payload: AddressInputPayload) => {
    try {
      setSubmitting(true);
      if (editing) {
        const res = await addressService.updateAddress(editing._id, payload);
        if (!res.success) {
          showToast(res.message || 'Update failed', 'error');
          return;
        }
        showToast('Address updated', 'success');
      } else {
        const res = await addressService.addAddress(payload);
        if (!res.success) {
          showToast(res.message || 'Failed to add address', 'error');
          return;
        }
        showToast('Address added', 'success');
      }
      setModalOpen(false);
      setEditing(null);
      await loadAddresses();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to save address'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const confirm = await Swal.fire({
      title: 'Delete Address?',
      text: 'This address will be permanently removed.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Delete',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await addressService.deleteAddress(id);
      if (res.success) {
        setAddresses((prev) => prev.filter((item) => item._id !== id));
        showToast('Address deleted', 'success');
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete address'), 'error');
    }
  };

  return (
    <AccountLayout>
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Saved Addresses</h1>
            <p className="text-sm text-gray-500">Manage your shipping locations</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 transition cursor-pointer"
          >
            + Add Address
          </button>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading addresses..." />
        ) : addresses.length === 0 ? (
          <EmptyState
            iconClass="fas fa-map-marker-alt"
            title="No addresses saved"
            description="Add a shipping address for faster checkout."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {addresses.map((addr) => (
              <div
                key={addr._id}
                className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5 text-sm">
                  <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold mb-2">
                    {addr.addressLabel || 'Address'}
                  </span>
                  <p className="font-bold text-gray-900">
                    {addr.houseName}
                    {addr.houseNumber ? `, #${addr.houseNumber}` : ''}
                  </p>
                  <p className="text-gray-600">
                    {addr.street}
                    {addr.post ? `, ${addr.post}` : ''}
                  </p>
                  <p className="text-gray-600">
                    {addr.district}, {addr.state || 'Kerala'} - {addr.pincode}
                  </p>
                  <p className="text-gray-700 font-medium pt-1">
                    Phone: {addr.phone}
                    {addr.altPhone ? ` / ${addr.altPhone}` : ''}
                  </p>
                </div>

                <div className="flex gap-3 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(addr);
                      setModalOpen(true);
                    }}
                    className="px-4 py-1.5 rounded-lg bg-gray-100 text-gray-800 text-xs font-bold hover:bg-gray-200 cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(addr._id)}
                    className="px-4 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AddressFormModal
        isOpen={modalOpen}
        title={editing ? 'Edit Address' : 'Add New Address'}
        initialAddress={editing}
        submitting={submitting}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
      />
    </AccountLayout>
  );
}
