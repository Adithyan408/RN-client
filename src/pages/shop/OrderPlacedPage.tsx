import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { MainLayout } from '../../components/layout/MainLayout';
import { paymentService, type PlaceOrderResponse } from '../../services/payment.service';
import { formatCurrency } from '../../utils/formatters';

export function OrderPlacedPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const initialState = (location.state as PlaceOrderResponse | null) ?? null;

  const [data, setData] = useState<PlaceOrderResponse | null>(initialState);
  const [loading, setLoading] = useState(!initialState?.orderId);

  useEffect(() => {
    if (initialState?.orderId) return;
    let active = true;
    const payment = searchParams.get('payment') ?? undefined;
    paymentService
      .getPlaceOrderSummary(payment)
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        // Fallback summary
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialState, searchParams]);

  return (
    <MainLayout>
      <main className="max-w-2xl mx-auto px-4 py-12">
        {loading ? (
          <LoadingSpinner message="Confirming order..." />
        ) : (
          <div className="bg-white rounded-3xl p-8 sm:p-12 shadow-lg border border-gray-100 text-center">
            <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-6">
              <i className="fas fa-check text-3xl" />
            </div>

            <h1 className="text-3xl font-black text-gray-900 mb-2">
              Order Placed Successfully!
            </h1>
            <p className="text-gray-500 text-sm mb-8">
              Thank you for shopping with ReadNest. Your books are being prepared.
            </p>

            {data?.orderId && (
              <div className="bg-gray-50 rounded-2xl p-5 text-left text-sm space-y-2 mb-8 border border-gray-100">
                <div className="flex justify-between">
                  <span className="text-gray-500">Order ID</span>
                  <span className="font-bold text-gray-900">{data.orderId}</span>
                </div>
                {data.totalAmount !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Total Paid</span>
                    <span className="font-bold text-indigo-600">
                      {formatCurrency(data.totalAmount)}
                    </span>
                  </div>
                )}
                {data.selectedAddress && (
                  <div className="pt-2 border-t text-gray-600">
                    <p className="font-semibold text-gray-800 mb-1">Delivery Address</p>
                    <p>
                      {data.selectedAddress.houseName}, {data.selectedAddress.street},{' '}
                      {data.selectedAddress.district} - {data.selectedAddress.pincode}
                    </p>
                    <p className="text-xs mt-1">Phone: {data.selectedAddress.phone}</p>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {data?.orderId && (
                <Link
                  to={`/orders/${data.orderId}`}
                  className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 transition"
                >
                  View Order Details
                </Link>
              )}
              <Link
                to="/"
                className="px-6 py-3 rounded-xl bg-gray-100 text-gray-800 font-bold text-sm hover:bg-gray-200 transition"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        )}
      </main>
    </MainLayout>
  );
}
