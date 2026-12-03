import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppDispatch } from '../../app/hooks';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Pagination } from '../../components/common/Pagination';
import { AccountLayout } from '../../components/layout/AccountLayout';
import { useUI } from '../../context/UIContext';
import { setUser } from '../../features/auth/authSlice';
import { setCartCount } from '../../features/cart/cartSlice';
import { extractErrorMessage } from '../../services/api';
import { walletService, type WalletResponse } from '../../services/wallet.service';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { loadRazorpayScript } from '../../utils/razorpay';

export function WalletPage() {
  const dispatch = useAppDispatch();
  const { showToast } = useUI();
  const [searchParams, setSearchParams] = useSearchParams();

  const currentPage = Number(searchParams.get('page')) || 1;
  const [data, setData] = useState<WalletResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [amountInput, setAmountInput] = useState('');
  const [addingMoney, setAddingMoney] = useState(false);

  const loadWallet = useCallback(async () => {
    try {
      const res = await walletService.getWallet(currentPage);
      setData(res);
      dispatch(setUser(res.user ?? null));
      dispatch(setCartCount(res.cartCount ?? 0));
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load wallet'), 'error');
    } finally {
      setLoading(false);
    }
  }, [currentPage, dispatch, showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadWallet);
  }, [loadWallet]);

  const handleAddMoney = async (e: FormEvent) => {
    e.preventDefault();
    const amount = Number(amountInput);
    if (!amount || amount < 1) {
      showToast('Please enter an amount of at least ₹1', 'error');
      return;
    }

    try {
      setAddingMoney(true);
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        showToast('Failed to load Razorpay checkout', 'error');
        return;
      }

      const orderRes = await walletService.createRazorpayOrder(amount);
      if (!orderRes.success || !orderRes.order) {
        showToast(orderRes.message || 'Could not create Razorpay order', 'error');
        return;
      }

      const key = data?.razorpayKey || import.meta.env.VITE_RAZORPAY_KEY || '';
      const rzp = new window.Razorpay({
        key,
        amount: orderRes.order.amount,
        currency: orderRes.order.currency,
        name: 'ReadNest Wallet',
        description: 'Add funds to ReadNest Wallet',
        order_id: orderRes.order.id,
        prefill: {
          name: data?.user?.name,
          email: data?.user?.email,
        },
        theme: { color: '#4f46e5' },
        handler: async (response) => {
          try {
            const verify = await walletService.verifyRazorpayPayment({
              ...response,
              amount,
            });
            if (verify.success) {
              setAddModalOpen(false);
              setAmountInput('');
              showToast('Money added to wallet!', 'success');
              await loadWallet();
            } else {
              showToast('Payment verification failed', 'error');
            }
          } catch (err) {
            showToast(extractErrorMessage(err, 'Wallet verification failed'), 'error');
          }
        },
      });
      rzp.open();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to initiate wallet top-up'), 'error');
    } finally {
      setAddingMoney(false);
    }
  };

  return (
    <AccountLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {loading || !data ? (
          <LoadingSpinner message="Loading wallet..." />
        ) : (
          <>
            {/* Hero Balance Card */}
            <div className="bg-gradient-to-br from-indigo-600 to-indigo-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <p className="text-indigo-200 text-xs font-bold uppercase tracking-widest mb-1">
                  Available Balance
                </p>
                <h1 className="text-4xl font-black tracking-tight">
                  {formatCurrency(data.wallet?.balance ?? 0)}
                </h1>
              </div>

              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="px-6 py-3 rounded-xl bg-white text-indigo-700 font-bold text-sm hover:bg-indigo-50 transition shadow cursor-pointer"
              >
                + Add Money
              </button>
            </div>

            {/* 3 Summary KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm">
                <p className="text-xs text-gray-400 font-bold uppercase">Total Added</p>
                <p className="text-2xl font-black text-emerald-600 mt-1">
                  {formatCurrency(data.totalAdded ?? 0)}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm">
                <p className="text-xs text-gray-400 font-bold uppercase">Total Refunds</p>
                <p className="text-2xl font-black text-indigo-600 mt-1">
                  {formatCurrency(data.totalRefunds ?? 0)}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm">
                <p className="text-xs text-gray-400 font-bold uppercase">Total Spent</p>
                <p className="text-2xl font-black text-rose-600 mt-1">
                  {formatCurrency(data.totalSpent ?? 0)}
                </p>
              </div>
            </div>

            {/* Transactions Table */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100">
                <h2 className="font-bold text-gray-900">Transaction History</h2>
              </div>

              {!data.wallet?.transactions?.length ? (
                <div className="p-8 text-center text-sm text-gray-500">
                  No wallet transactions yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                      <tr>
                        <th className="px-6 py-3">Date</th>
                        <th className="px-6 py-3">Type</th>
                        <th className="px-6 py-3">Note</th>
                        <th className="px-6 py-3">Order ID</th>
                        <th className="px-6 py-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {data.wallet.transactions.map((txn, idx) => (
                        <tr key={txn._id || `${txn.date}-${idx}`}>
                          <td className="px-6 py-4 text-gray-600 whitespace-nowrap">
                            {formatDate(txn.date)}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                                txn.type === 'credit'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {txn.type}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-gray-800">{txn.note}</td>
                          <td className="px-6 py-4 text-gray-500 font-mono text-xs">
                            {txn.orderId || '—'}
                          </td>
                          <td
                            className={`px-6 py-4 text-right font-bold whitespace-nowrap ${
                              txn.type === 'credit' ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {txn.type === 'credit' ? '+' : '-'}
                            {formatCurrency(txn.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <Pagination
                currentPage={data.currentPage ?? 1}
                totalPages={data.totalPages ?? 1}
                onPageChange={(page) => setSearchParams({ page: String(page) })}
              />
            </div>
          </>
        )}
      </div>

      {/* Add Money Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900">Add Money to Wallet</h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <i className="fas fa-times" />
              </button>
            </div>
            <form onSubmit={handleAddMoney} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="Enter amount"
                  required
                  className="w-full border rounded-xl px-4 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={addingMoney}
                className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
              >
                {addingMoney ? 'Opening Razorpay...' : 'Proceed to Pay'}
              </button>
            </form>
          </div>
        </div>
      )}
    </AccountLayout>
  );
}
