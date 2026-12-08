import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useAppDispatch } from '../../app/hooks';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { StatusBanner } from '../../components/common/StatusBanner';
import { MainLayout } from '../../components/layout/MainLayout';
import { useUI } from '../../context/UIContext';
import { setUser } from '../../features/auth/authSlice';
import { setCartCount } from '../../features/cart/cartSlice';
import { extractErrorMessage } from '../../services/api';
import { orderService, type OrderDetailsResponse } from '../../services/order.service';
import { FALLBACK_BOOK_IMAGE, formatCurrency, formatDate, resolveImageUrl } from '../../utils/formatters';

export function OrderDetailsPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { showToast } = useUI();
  const [searchParams] = useSearchParams();

  const [data, setData] = useState<OrderDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const urlError = searchParams.get('error');

  const fetchDetails = useCallback(async () => {
    if (!orderId) return;
    try {
      const res = await orderService.getOrderDetails(orderId);
      setData(res);
      dispatch(setUser(res.user ?? null));
      dispatch(setCartCount(res.cartCount ?? 0));
    } catch (err) {
      showToast(extractErrorMessage(err, 'Order not found'), 'error');
      navigate('/orders', { replace: true });
    } finally {
      setLoading(false);
    }
  }, [orderId, dispatch, navigate, showToast]);

  useEffect(() => {
    void Promise.resolve().then(fetchDetails);
  }, [fetchDetails]);

  const handleFullCancel = async () => {
    if (!data?.order) return;
    const confirm = await Swal.fire({
      title: 'Cancel Entire Order?',
      text: 'This coupon order must be cancelled in full. Continue?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Yes, cancel order',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await orderService.cancelFullOrder(data.order.orderId);
      if (res.success) {
        showToast(res.message || 'Order cancelled', 'success');
        await fetchDetails();
      } else {
        showToast(res.message || 'Could not cancel order', 'error');
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to cancel order'), 'error');
    }
  };

  const handleCancelItem = async (itemId: string) => {
    if (!data?.order) return;
    const confirm = await Swal.fire({
      title: 'Cancel Item?',
      text: 'Are you sure you want to cancel this item?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Cancel Item',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await orderService.cancelItem(data.order.orderId, itemId);
      if (res.success) {
        showToast(res.message || 'Item cancelled', 'success');
        await fetchDetails();
      } else {
        showToast(res.message || 'Cannot cancel item', 'error');
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to cancel item'), 'error');
    }
  };

  const handleReturnItem = async (itemId: string) => {
    if (!data?.order) return;
    const result = await Swal.fire({
      title: 'Request Return',
      input: 'textarea',
      inputLabel: 'Reason for return',
      inputPlaceholder: 'Please explain why you want to return this item...',
      showCancelButton: true,
      confirmButtonText: 'Submit Request',
      inputValidator: (value) => {
        if (!value || value.trim().length < 3) {
          return 'Please enter a valid return reason.';
        }
        return null;
      },
    });
    if (!result.isConfirmed || !result.value) return;

    try {
      const res = await orderService.returnItem(
        data.order.orderId,
        itemId,
        String(result.value).trim(),
      );
      if (res.success === false) {
        showToast(res.message || 'Return request failed', 'error');
      } else {
        showToast('Return request submitted', 'success');
        await fetchDetails();
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to submit return request'), 'error');
    }
  };

  if (loading || !data) {
    return (
      <MainLayout>
        <LoadingSpinner fullPage message="Loading order details..." />
      </MainLayout>
    );
  }

  const { order, selectedAddress, isInvoiceAvailable, canCancelIndividually, isRetryEligible } =
    data;

  const billingSubtotal = order.total ?? order.subtotal ?? order.finalPayable ?? 0;
  const finalPayableAmount = order.finalPayable ?? order.payableAmount ?? billingSubtotal;

  const getStatusBadgeClasses = (status: string): string => {
    const normalized = status.toLowerCase();
    if (normalized === 'cancelled' || normalized === 'failed') {
      return 'bg-red-100 text-red-700';
    }
    if (normalized === 'delivered' || normalized === 'completed' || normalized === 'paid') {
      return 'bg-emerald-100 text-emerald-700';
    }
    if (normalized === 'returned' || normalized === 'return_requested') {
      return 'bg-amber-100 text-amber-700';
    }
    return 'bg-indigo-50 text-indigo-700';
  };

  return (
    <MainLayout>
      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/orders"
              className="p-2 rounded-xl bg-white border border-gray-200 text-gray-600 hover:text-gray-900"
            >
              <i className="fas fa-arrow-left" />
            </Link>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-gray-900">
                Order #{order.orderId}
              </h1>
              <p className="text-xs text-gray-500">Placed on {formatDate(order.createdAt)}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold uppercase ${getStatusBadgeClasses(order.status)}`}
            >
              {order.status}
            </span>

            {isRetryEligible && (
              <button
                type="button"
                onClick={() => navigate(`/checkout/payment?retry=db&orderId=${order.orderId}`)}
                className="px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 cursor-pointer"
              >
                Retry Payment
              </button>
            )}

            {!canCancelIndividually && order.status !== 'cancelled' && order.status !== 'completed' && (
              <button
                type="button"
                onClick={() => void handleFullCancel()}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 cursor-pointer"
              >
                Cancel Full Order
              </button>
            )}

            {isInvoiceAvailable && (
              <a
                href={orderService.getInvoiceDownloadUrl(order.orderId)}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-gray-800 inline-flex items-center gap-2"
              >
                <i className="fas fa-file-pdf" />
                Download Invoice
              </a>
            )}
          </div>
        </div>

        {urlError === 'item-unavailable' && (
          <StatusBanner
            type="error"
            message="One or more items in this order are no longer available for retry."
          />
        )}

        {/* 3-Column Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm space-y-2 text-sm">
            <h2 className="text-xs font-black text-gray-400 uppercase tracking-wider">
              Billing Summary
            </h2>
            <div className="flex justify-between">
              <span className="text-gray-500">Order Total</span>
              <span className="font-semibold">{formatCurrency(billingSubtotal)}</span>
            </div>
            {Boolean(order.discount) && (
              <div className="flex justify-between text-emerald-600">
                <span>Discount ({order.couponCode || 'Coupon'})</span>
                <span className="font-semibold">- {formatCurrency(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-gray-500">Shipping</span>
              <span className="font-semibold">{formatCurrency(order.shippingCharge ?? 0)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t font-black text-gray-900">
              <span>Final Payable</span>
              <span className="text-indigo-600">{formatCurrency(finalPayableAmount)}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm space-y-2 text-sm">
            <h2 className="text-xs font-black text-gray-400 uppercase tracking-wider">
              Payment &amp; Status
            </h2>
            <p className="text-gray-700">
              <span className="text-gray-500">Order Status: </span>
              <span className="font-bold uppercase">{order.status}</span>
            </p>
            {order.paymentMethod && (
              <p className="text-gray-700">
                <span className="text-gray-500">Method: </span>
                <span className="font-bold">{order.paymentMethod}</span>
              </p>
            )}
            {order.paymentStatus && (
              <p className="text-gray-700">
                <span className="text-gray-500">Payment: </span>
                <span className="font-bold uppercase">{order.paymentStatus}</span>
              </p>
            )}
            {order.paymentId && (
              <p className="text-gray-700 break-all">
                <span className="text-gray-500">Payment ID: </span>
                <span className="font-mono text-xs">{order.paymentId}</span>
              </p>
            )}
            {order.couponCode && (
              <p className="text-xs text-amber-700 bg-amber-50 p-2 rounded-lg mt-2">
                Coupon order: individual item cancellation is restricted to protect the minimum purchase rule.
              </p>
            )}
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm space-y-1.5 text-sm">
            <h2 className="text-xs font-black text-gray-400 uppercase tracking-wider">
              Shipping Address
            </h2>
            {selectedAddress ? (
              <>
                <p className="font-bold text-gray-900">
                  {selectedAddress.addressLabel || 'Delivery Address'}
                </p>
                <p className="text-gray-600">
                  {selectedAddress.houseName}, {selectedAddress.street}
                </p>
                <p className="text-gray-600">
                  {selectedAddress.district}, {selectedAddress.state || 'Kerala'} -{' '}
                  {selectedAddress.pincode}
                </p>
                <p className="text-gray-700 font-medium">Phone: {selectedAddress.phone}</p>
              </>
            ) : (
              <p className="text-gray-500">Address unavailable</p>
            )}
          </div>
        </div>

        {/* Order Items */}
        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-gray-900">Ordered Items</h2>

          <div className="divide-y divide-gray-100">
            {(order.items ?? []).map((item, idx) => {
              const rawImg = Array.isArray(item.productImage)
                ? item.productImage[0]
                : item.productImage;
              const imgSrc = rawImg || item.product?.productImage?.[0];
              const itemSubtotal = item.subtotal ?? (item.unitPrice ?? 0) * item.quantity;
              const canCancelItem =
                canCancelIndividually &&
                (item.status === 'ordered' || item.status === 'shipped');
              const canReturnItem =
                item.status === 'delivered' &&
                (!item.returnStatus || item.returnStatus === 'none');

              return (
                <div key={item._id || idx} className="py-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                    <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0">
                      <img
                        src={resolveImageUrl(imgSrc, FALLBACK_BOOK_IMAGE)}
                        alt={item.productName || 'Book cover'}
                        className="w-16 h-20 object-cover rounded-xl bg-gray-100 shrink-0"
                      />

                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-gray-900 line-clamp-2 break-words">
                          {item.productName}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Qty: {item.quantity} × {formatCurrency(item.unitPrice)} ={' '}
                          <span className="font-bold text-gray-800">
                            {formatCurrency(itemSubtotal)}
                          </span>
                        </p>
                        <span
                          className={`inline-block mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${getStatusBadgeClasses(item.status)}`}
                        >
                          {item.status}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      {canCancelItem && (
                        <button
                          type="button"
                          onClick={() => void handleCancelItem(item._id)}
                          className="px-3.5 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100 cursor-pointer"
                        >
                          Cancel Item
                        </button>
                      )}
                      {canReturnItem && (
                        <button
                          type="button"
                          onClick={() => void handleReturnItem(item._id)}
                          className="px-3.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-600 text-xs font-bold hover:bg-indigo-100 cursor-pointer"
                        >
                          Request Return
                        </button>
                      )}
                    </div>
                  </div>

                  {item.returnStatus && item.returnStatus !== 'none' && (
                    <div
                      className={`p-3 rounded-xl text-xs ${
                        item.returnStatus === 'approved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : item.returnStatus === 'rejected'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      <p className="font-bold uppercase">
                        Return Status: {item.returnStatus}
                      </p>
                      {item.returnReason && <p className="mt-1">Reason: {item.returnReason}</p>}
                      {item.adminReturnNote && (
                        <p className="mt-1 font-medium">Admin Note: {item.adminReturnNote}</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </MainLayout>
  );
}
