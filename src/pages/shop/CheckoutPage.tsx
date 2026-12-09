import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AddressFormModal } from '../../components/common/AddressFormModal';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { MainLayout } from '../../components/layout/MainLayout';
import { useUI } from '../../context/UIContext';
import { extractErrorMessage, isUnauthorizedError } from '../../services/api';
import { checkoutService, type AddressInputPayload } from '../../services/checkout.service';
import type { Address, BreadcrumbItem, CartItem } from '../../types/user.types';
import { FALLBACK_BOOK_IMAGE, formatCurrency, resolveImageUrl } from '../../utils/formatters';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { showToast } = useUI();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectModalOpen, setSelectModalOpen] = useState(false);
  const [chosenAddressId, setChosenAddressId] = useState('');
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [savingAddress, setSavingAddress] = useState(false);

  const loadCheckout = useCallback(async () => {
    try {
      const res = await checkoutService.getCheckout();
      if (res.redirectTo === '/' || (res.cart && res.cart.length === 0)) {
        navigate('/cart', { replace: true });
        return;
      }
      setCart(res.cart ?? []);
      setAddresses(res.addresses ?? []);
      setSelectedAddress(res.selectedAddress ?? res.addresses?.[0] ?? null);
      setChosenAddressId(res.selectedAddress?._id ?? res.addresses?.[0]?._id ?? '');
      setBreadcrumbs(res.breadcrumbs ?? []);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        navigate('/login', { replace: true });
      } else {
        showToast(extractErrorMessage(err, 'Failed to load checkout'), 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [navigate, showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadCheckout);
  }, [loadCheckout]);

  const handleQtyChange = async (productId: string, nextQty: number, stock: number) => {
    if (nextQty < 1 || nextQty > Math.min(stock, 10)) return;
    try {
      const res = await checkoutService.updateQuantity(productId, nextQty);
      if (!res.success) {
        showToast(res.message || 'Could not update quantity', 'error');
        return;
      }
      setCart((prev) =>
        prev.map((item) =>
          item._id === productId ? { ...item, quantity: nextQty } : item,
        ),
      );
    } catch (err) {
      showToast(extractErrorMessage(err, 'Quantity update failed'), 'error');
    }
  };

  const handleConfirmSelectedAddress = async () => {
    if (!chosenAddressId) return;
    try {
      await checkoutService.selectAddress(chosenAddressId);
      const found = addresses.find((a) => a._id === chosenAddressId) ?? null;
      setSelectedAddress(found);
      setSelectModalOpen(false);
      showToast('Delivery address updated', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to select address'), 'error');
    }
  };

  const handleSaveAddressForm = async (payload: AddressInputPayload) => {
    try {
      setSavingAddress(true);
      if (editingAddress) {
        await checkoutService.saveAddress({ ...payload, addressId: editingAddress._id });
      } else {
        await checkoutService.addNewAddress(payload);
      }
      setFormModalOpen(false);
      setEditingAddress(null);
      await loadCheckout();
      showToast('Address saved successfully', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to save address'), 'error');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleProceedToPayment = async () => {
    if (!selectedAddress) {
      showToast('Please select or add a delivery address first', 'error');
      return;
    }
    try {
      await checkoutService.selectAddress(selectedAddress._id);
      navigate('/checkout/payment');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to proceed to payment'), 'error');
    }
  };

  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);
  const totalAmount = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  return (
    <MainLayout>
      <main className="max-w-7xl mx-auto px-4 py-6 lg:py-10">
        <Breadcrumbs items={breadcrumbs} />

        {loading ? (
          <LoadingSpinner message="Preparing checkout..." />
        ) : (
          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 mt-4">
            <div className="flex-1 min-w-0 space-y-6">
              {/* Delivery Address Card */}
              <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-gray-100">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <i className="fas fa-map-marker-alt text-indigo-600" />
                    Delivery Address
                  </h2>
                  <div className="flex gap-2">
                    {addresses.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectModalOpen(true)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-600 text-xs font-bold hover:bg-indigo-100 cursor-pointer"
                      >
                        Change
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAddress(null);
                        setFormModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-bold hover:bg-gray-800 cursor-pointer"
                    >
                      + Add New
                    </button>
                  </div>
                </div>

                {selectedAddress ? (
                  <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-sm space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-900">
                        {selectedAddress.addressLabel || 'Delivery Address'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAddress(selectedAddress);
                          setFormModalOpen(true);
                        }}
                        className="text-xs text-indigo-600 font-semibold hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="text-gray-700">
                      {selectedAddress.houseName}
                      {selectedAddress.houseNumber ? ` (${selectedAddress.houseNumber})` : ''},{' '}
                      {selectedAddress.street}
                    </p>
                    <p className="text-gray-600">
                      {selectedAddress.district} - {selectedAddress.pincode}
                    </p>
                    <p className="text-gray-600">Phone: {selectedAddress.phone}</p>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">
                    No delivery address found. Please add an address to continue.
                  </p>
                )}
              </div>

              {/* Review Items */}
              <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-gray-100">
                <h2 className="text-lg font-bold text-gray-900 mb-4">Review Items</h2>
                <div className="divide-y divide-gray-100">
                  {cart.map((item) => (
                    <div
                      key={item._id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                    >
                      <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0">
                        <img
                          src={resolveImageUrl(item.image, FALLBACK_BOOK_IMAGE)}
                          alt={item.name}
                          className="w-16 h-20 object-cover rounded-lg bg-gray-100 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-gray-900 text-sm line-clamp-2 break-words leading-snug">
                            {item.name}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {formatCurrency(item.price)} each
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                        <div className="flex items-center border border-gray-200 rounded-lg bg-gray-50 shrink-0">
                          <button
                            type="button"
                            disabled={item.quantity <= 1}
                            onClick={() =>
                              void handleQtyChange(item._id, item.quantity - 1, item.stock)
                            }
                            className="px-2.5 py-1 text-sm disabled:opacity-40 cursor-pointer"
                          >
                            -
                          </button>
                          <span className="px-2.5 py-1 text-xs font-bold">{item.quantity}</span>
                          <button
                            type="button"
                            disabled={item.quantity >= Math.min(item.stock, 10)}
                            onClick={() =>
                              void handleQtyChange(item._id, item.quantity + 1, item.stock)
                            }
                            className="px-2.5 py-1 text-sm disabled:opacity-40 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                        <p className="font-bold text-gray-900 text-sm min-w-[70px] text-right shrink-0">
                          {formatCurrency(item.price * item.quantity)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="w-full lg:w-96 shrink-0">
              <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-100 lg:sticky lg:top-[calc(var(--navbar-height,80px)+1rem)]">
                <h2 className="text-lg font-bold text-gray-900 mb-5">Order Summary</h2>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Items</span>
                    <span className="font-semibold text-gray-900">{totalItems}</span>
                  </div>
                  <div className="flex justify-between text-base font-black text-gray-900 border-t pt-4">
                    <span>Estimated Total</span>
                    <span className="text-indigo-600">{formatCurrency(totalAmount)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleProceedToPayment()}
                  className="w-full mt-6 py-3.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <i className="fas fa-lock text-xs" />
                  <span>Secure Payment</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Select Address Modal */}
      {selectModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900">Select Delivery Address</h3>
              <button
                type="button"
                onClick={() => setSelectModalOpen(false)}
                className="text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <i className="fas fa-times" />
              </button>
            </div>
            <div className="space-y-3 max-h-72 overflow-y-auto">
              {addresses.map((addr) => (
                <label
                  key={addr._id}
                  className={`block p-3.5 rounded-xl border cursor-pointer transition ${
                    chosenAddressId === addr._id
                      ? 'border-indigo-600 bg-indigo-50/40'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="chosenAddress"
                      checked={chosenAddressId === addr._id}
                      onChange={() => setChosenAddressId(addr._id)}
                      className="mt-1"
                    />
                    <div className="text-sm">
                      <p className="font-bold text-gray-900">
                        {addr.addressLabel || 'Address'}
                      </p>
                      <p className="text-gray-600">
                        {addr.houseName}, {addr.street}, {addr.district} - {addr.pincode}
                      </p>
                      <p className="text-gray-500 text-xs mt-0.5">Phone: {addr.phone}</p>
                    </div>
                  </div>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-3 pt-2 border-t">
              <button
                type="button"
                onClick={() => setSelectModalOpen(false)}
                className="px-4 py-2 rounded-lg border text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmSelectedAddress()}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
              >
                Use Selected Address
              </button>
            </div>
          </div>
        </div>
      )}

      <AddressFormModal
        isOpen={formModalOpen}
        title={editingAddress ? 'Edit Address' : 'Add New Address'}
        initialAddress={editingAddress}
        submitting={savingAddress}
        onClose={() => {
          setFormModalOpen(false);
          setEditingAddress(null);
        }}
        onSubmit={handleSaveAddressForm}
      />
    </MainLayout>
  );
}
