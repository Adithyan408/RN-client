import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAppDispatch } from '../../app/hooks';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { MainLayout } from '../../components/layout/MainLayout';
import { useUI } from '../../context/UIContext';
import { setUser } from '../../features/auth/authSlice';
import { setCartCount } from '../../features/cart/cartSlice';
import axios from 'axios';
import { extractErrorMessage, isUnauthorizedError } from '../../services/api';
import { paymentService, type PaymentPageResponse } from '../../services/payment.service';
import { walletService } from '../../services/wallet.service';
import { formatCurrency } from '../../utils/formatters';
import { loadRazorpayScript } from '../../utils/razorpay';

export function PaymentPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { showToast } = useUI();
  const [searchParams] = useSearchParams();

  const retry = searchParams.get('retry') ?? undefined;
  const orderId = searchParams.get('orderId') ?? undefined;

  const [data, setData] = useState<PaymentPageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [selectedCoupon, setSelectedCoupon] = useState('');
  const [couponDropdownOpen, setCouponDropdownOpen] = useState(false);
  const [couponMessage, setCouponMessage] = useState('');
  const [couponError, setCouponError] = useState(false);
  const [discount, setDiscount] = useState(0);
  const [payableAmount, setPayableAmount] = useState(0);
  const [processing, setProcessing] = useState(false);

  const loadPaymentData = useCallback(async () => {
    try {
      const res = await paymentService.getPaymentPage({ retry, orderId });
      if (res.redirectTo === '/orders' || res.redirectTo?.startsWith('/orders')) {
        navigate(res.redirectTo, { replace: true });
        return;
      }
      setData(res);
      setPaymentMethod(res.selectedPaymentMethod ?? '');
      setSelectedCoupon(res.appliedCoupon ?? '');
      setDiscount(res.discount ?? 0);
      setPayableAmount(res.payableAmount ?? 0);
      dispatch(setUser(res.user ?? null));
      dispatch(setCartCount(res.cartCount ?? 0));
    } catch (err) {
      if (isUnauthorizedError(err)) {
        navigate('/login', { replace: true });
      } else {
        showToast(extractErrorMessage(err, 'Unable to load payment page'), 'error');
        navigate('/cart', { replace: true });
      }
    } finally {
      setLoading(false);
    }
  }, [retry, orderId, dispatch, navigate, showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadPaymentData);
  }, [loadPaymentData]);

  const handleMethodChange = async (method: string) => {
    setPaymentMethod(method);
    if (!method) return;
    try {
      await paymentService.savePaymentMethod(method);
    } catch {
      // Non-blocking preference save
    }
  };

  const handleApplyCoupon = async (code: string) => {
    setCouponDropdownOpen(false);
    setCouponMessage('');
    setCouponError(false);
    try {
      const res = await paymentService.applyCoupon(code);
      if (!res.success) {
        setCouponError(true);
        setCouponMessage(res.message || 'Cannot apply coupon');
        return;
      }
      setSelectedCoupon(code);
      setDiscount(res.discount ?? 0);
      setPayableAmount(res.finalAmount ?? payableAmount);
      setCouponMessage(`Coupon ${code} applied!`);
    } catch (err) {
      setCouponError(true);
      setCouponMessage(extractErrorMessage(err, 'Failed to apply coupon'));
    }
  };

  const handleRemoveCoupon = async () => {
    try {
      const res = await paymentService.removeCoupon();
      if (res.success) {
        setSelectedCoupon('');
        setDiscount(res.discount ?? 0);
        if (res.payableAmount !== undefined) {
          setPayableAmount(res.payableAmount);
        }
        setCouponMessage('');
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to remove coupon'), 'error');
    }
  };

  const handleProcessPayment = async () => {
    if (!paymentMethod) {
      showToast('Please select a payment method.', 'error');
      return;
    }

    try {
      setProcessing(true);
      await paymentService.savePaymentMethod(paymentMethod);

      if (paymentMethod === 'COD') {
        const res = await paymentService.placeOrder('COD');
        if (res.redirectTo?.includes('/payment-failed')) {
          navigate(res.redirectTo);
          return;
        }
        dispatch(setCartCount(0));
        navigate('/place-order?payment=COD', { state: res });
        return;
      }

      if (paymentMethod === 'WALLET') {
        const walletRes = await walletService.payWithWallet();
        if (!walletRes.success) {
          showToast(walletRes.message || 'Wallet payment failed', 'error');
          return;
        }
        const orderRes = await paymentService.placeOrder('WALLET');
        dispatch(setCartCount(0));
        navigate('/place-order?payment=WALLET', { state: orderRes });
        return;
      }

      // Razorpay flow
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        showToast('Unable to load Razorpay checkout. Check your connection.', 'error');
        return;
      }

      const rzpOrder = await paymentService.createRazorpayOrder();
      if (!rzpOrder.success || !rzpOrder.order) {
        showToast(rzpOrder.message || 'Unable to initiate payment', 'error');
        return;
      }

      const key =
        data?.razorpayKey || import.meta.env.VITE_RAZORPAY_KEY || '';

      const rzp = new window.Razorpay({
        key,
        amount: rzpOrder.order.amount,
        currency: rzpOrder.order.currency,
        name: 'ReadNest',
        description: 'Book Order Payment',
        order_id: rzpOrder.order.id,
        prefill: {
          name: data?.user?.name,
          email: data?.user?.email,
        },
        theme: { color: '#2563eb' },
        handler: async (response) => {
          try {
            const verify = await paymentService.verifyRazorpayPayment(response);
            if (!verify.success) {
              navigate('/payment-failed?reason=Payment verification failed');
              return;
            }
            const placed = await paymentService.placeOrder('Razorpay');
            dispatch(setCartCount(0));
            navigate('/place-order?payment=Razorpay', { state: placed });
          } catch {
            navigate('/payment-failed?reason=Payment verification failed');
          }
        },
      });

      rzp.on('payment.failed', (resp) => {
        const reason = resp.error?.description || 'Payment failed';
        navigate(`/payment-failed?reason=${encodeURIComponent(reason)}`);
      });

      rzp.open();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const redirectTo = (err.response?.data as { redirectTo?: string } | undefined)?.redirectTo;
        if (redirectTo) {
          navigate(redirectTo);
          return;
        }
      }
      showToast(extractErrorMessage(err, 'Payment could not be completed'), 'error');
    } finally {
      setProcessing(false);
    }
  };

  if (loading || !data) {
    return (
      <MainLayout>
        <LoadingSpinner fullPage message="Loading payment options..." />
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <main className="max-w-7xl mx-auto px-4 py-6 lg:py-10">
        <Breadcrumbs items={data.breadcrumbs ?? []} />

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-10 mt-6">
          <div className="flex-1 min-w-0 space-y-6">
            <div className="bg-white p-5 lg:p-6 rounded-2xl shadow-sm border border-gray-100">
              <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <i className="fas fa-truck text-blue-600 text-sm" /> Shipping Details
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="space-y-1">
                  <p className="text-gray-400 font-medium uppercase text-[10px] tracking-wider">
                    Recipient
                  </p>
                  <p className="font-bold text-gray-800">{data.user?.name}</p>
                  <p className="text-gray-500">{data.user?.email}</p>
                </div>
                {data.selectedAddress && (
                  <div className="space-y-1 border-t md:border-t-0 md:border-l pt-3 md:pt-0 md:pl-4">
                    <p className="text-gray-400 font-medium uppercase text-[10px] tracking-wider">
                      Delivery To
                    </p>
                    <p className="font-bold text-gray-800">
                      {data.selectedAddress.addressLabel || 'Delivery'} Address
                    </p>
                    <p className="text-gray-500 leading-tight">
                      {data.selectedAddress.houseName}, {data.selectedAddress.street},{' '}
                      {data.selectedAddress.district}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white p-5 lg:p-6 rounded-2xl shadow-sm border border-gray-100">
              <h2 className="text-lg font-bold text-gray-800 mb-4">Order Items</h2>
              <div className="max-h-60 overflow-y-auto no-scrollbar divide-y divide-gray-50">
                {data.cart.map((item) => (
                  <div key={item._id} className="py-3 flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-800 line-clamp-2 break-words">
                        {item.name}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Qty: {item.quantity} × {formatCurrency(item.price)}
                      </p>
                    </div>
                    <p className="text-sm font-black text-gray-900 shrink-0 text-right">
                      {formatCurrency(item.price * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t flex justify-between items-center">
                <span className="text-gray-500 font-medium">Cart Subtotal</span>
                <span className="text-lg font-black text-gray-900">
                  {formatCurrency(data.totalAmount)}
                </span>
              </div>
            </div>
          </div>

          <div className="w-full lg:w-96 shrink-0">
            <div className="bg-white p-6 lg:p-8 rounded-2xl shadow-xl border border-blue-50 lg:sticky lg:top-[calc(var(--navbar-height,80px)+1rem)]">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Checkout</h2>

              <div className="space-y-2">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest">
                  Select Payment
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => void handleMethodChange(e.target.value)}
                  className="w-full p-4 bg-gray-50 border-2 border-transparent rounded-xl focus:border-blue-500 outline-none transition-all font-bold text-gray-700"
                >
                  <option value="">Choose method...</option>
                  <option value="COD" disabled={payableAmount > 1000}>
                    Cash On Delivery {payableAmount > 1000 ? '(Disabled > ₹1k)' : ''}
                  </option>
                  <option value="Razorpay">Online Payment (Razorpay)</option>
                  <option value="WALLET" disabled={!data.isWalletUsable}>
                    Wallet Balance ({formatCurrency(Math.floor(data.walletBalance))})
                  </option>
                </select>
              </div>

              <div className="mt-8">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest block mb-2">
                  Have a Coupon?
                </label>
                <div className="relative">
                  <div
                    onClick={() => setCouponDropdownOpen((prev) => !prev)}
                    className="w-full p-4 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50 cursor-pointer flex justify-between items-center hover:border-blue-300 transition"
                  >
                    <span className="text-sm font-bold text-blue-600 truncate">
                      {selectedCoupon || 'Select a coupon'}
                    </span>
                    {selectedCoupon && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleRemoveCoupon();
                        }}
                        className="bg-red-100 text-red-600 text-[10px] font-black px-2 py-1 rounded ml-2 cursor-pointer"
                      >
                        REMOVE
                      </button>
                    )}
                    <i className="fas fa-chevron-down text-gray-400 text-xs ml-2" />
                  </div>

                  {couponDropdownOpen && (
                    <div className="absolute w-full bg-white border rounded-xl mt-2 shadow-2xl max-h-56 overflow-y-auto z-50">
                      {data.coupons.length === 0 ? (
                        <p className="text-xs text-gray-400 p-4 text-center italic">
                          No coupons available for this order.
                        </p>
                      ) : (
                        data.coupons.map((c) => (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => void handleApplyCoupon(c.code)}
                            className="w-full text-left p-4 border-b last:border-0 cursor-pointer hover:bg-blue-50 transition"
                          >
                            <div className="flex justify-between items-center mb-1">
                              <span className="font-black text-blue-600">{c.code}</span>
                              <span className="text-green-600 font-bold text-xs">
                                {c.discount}% OFF
                              </span>
                            </div>
                            <p className="text-[10px] text-gray-500 italic">
                              Min Purchase: {formatCurrency(c.minPurchase ?? 0)}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  )}

                  {couponMessage && (
                    <p
                      className={`text-[10px] font-bold mt-2 uppercase ${
                        couponError ? 'text-red-600' : 'text-emerald-600'
                      }`}
                    >
                      {couponMessage}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-8 pt-6 border-t space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500 font-medium">Subtotal</span>
                  <span className="font-bold text-gray-800">
                    {formatCurrency(data.subtotal)}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500 font-medium">Discount Applied</span>
                    <span className="font-bold text-green-600">
                      - {formatCurrency(discount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500 font-medium">Delivery</span>
                  <span className="font-bold text-gray-800">
                    {formatCurrency(data.shippingCharge)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-4">
                  <span className="font-black text-gray-900 uppercase tracking-tighter">
                    Total
                  </span>
                  <span className="text-2xl font-black text-blue-600">
                    {formatCurrency(payableAmount)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={processing}
                onClick={() => void handleProcessPayment()}
                className="w-full mt-8 bg-blue-600 text-white py-4 rounded-xl font-black text-lg shadow-lg shadow-blue-100 hover:bg-blue-700 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <span>{processing ? 'Processing...' : 'Pay Now'}</span>
                <i className="fas fa-arrow-right text-sm" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </MainLayout>
  );
}
