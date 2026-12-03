import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MainLayout } from '../../components/layout/MainLayout';
import { paymentService, type PaymentFailedResponse } from '../../services/payment.service';

export function PaymentFailedPage() {
  const [searchParams] = useSearchParams();
  const reasonParam = searchParams.get('reason') ?? undefined;
  const [info, setInfo] = useState<PaymentFailedResponse | null>(null);

  useEffect(() => {
    let active = true;
    paymentService
      .getPaymentFailed(reasonParam)
      .then((res) => {
        if (active) setInfo(res);
      })
      .catch(() => {
        // Fallback info
      });
    return () => {
      active = false;
    };
  }, [reasonParam]);

  const reason =
    info?.reason || reasonParam || 'Your payment could not be completed.';
  const retryUrl = info?.retryUrl || '/checkout/payment?retry=true';

  return (
    <MainLayout>
      <main className="max-w-xl mx-auto px-4 py-12">
        <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-lg border border-red-100 text-center">
          <div className="w-20 h-20 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-6">
            <i className="fas fa-circle-xmark text-4xl" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 mb-2">
            Payment Failed
          </h1>
          <p className="text-sm text-red-600 font-semibold mb-6">{reason}</p>

          <div className="bg-gray-50 rounded-2xl p-5 text-left text-xs text-gray-600 space-y-2 mb-8">
            <p className="font-bold text-gray-800">What you can do:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Check your card/UPI balance or internet connection.</li>
              <li>Retry your payment before the session expires.</li>
              <li>Return to cart to pick another payment method.</li>
            </ul>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {!info?.retryExpired && (
              <Link
                to={retryUrl}
                className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 transition"
              >
                Retry Payment
              </Link>
            )}
            <Link
              to="/cart"
              className="px-6 py-3 rounded-xl bg-gray-100 text-gray-800 font-bold text-sm hover:bg-gray-200 transition"
            >
              Back to Cart
            </Link>
          </div>
        </div>
      </main>
    </MainLayout>
  );
}
