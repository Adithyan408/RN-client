import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useAppDispatch } from '../../app/hooks';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useUI } from '../../context/UIContext';
import { setAdminAuthenticated } from '../../features/auth/authSlice';
import { adminService } from '../../services/admin.service';
import { extractErrorMessage, isUnauthorizedError } from '../../services/api';
import type { BreadcrumbItem, Order } from '../../types/user.types';
import { FALLBACK_BOOK_IMAGE, formatCurrency, formatDate, resolveImageUrl } from '../../utils/formatters';

export function AdminOrderDetailsPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { showToast } = useUI();

  const [order, setOrder] = useState<Order | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrder = useCallback(async () => {
    if (!orderId) return;
    try {
      const res = await adminService.getOrderDetails(orderId);
      setOrder(res.order);
      setBreadcrumbs(res.breadcrumbs ?? []);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        dispatch(setAdminAuthenticated(false));
        navigate('/admin/login', { replace: true });
      } else {
        showToast(extractErrorMessage(err, 'Order not found'), 'error');
        navigate('/admin/orders', { replace: true });
      }
    } finally {
      setLoading(false);
    }
  }, [orderId, dispatch, navigate, showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadOrder);
  }, [loadOrder]);

  const handleUpdateItemStatus = async (itemId: string, status: string) => {
    if (!order) return;
    try {
      const res = await adminService.updateOrderItemStatus(order.orderId, itemId, status);
      if (res.success) {
        showToast(`Item marked as ${status}`, 'success');
        await loadOrder();
      } else {
        showToast(res.message || 'Status update failed', 'error');
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Status update failed'), 'error');
    }
  };

  const handleApproveReturn = async (itemId: string) => {
    if (!order) return;
    const confirm = await Swal.fire({
      title: 'Approve Return & Refund?',
      text: 'This will refund the item value to the customer wallet.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Approve',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await adminService.approveReturn(order.orderId, itemId);
      if (res.success) {
        showToast(res.message || 'Return approved', 'success');
        await loadOrder();
      } else {
        showToast(res.message || 'Approval failed', 'error');
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Approval failed'), 'error');
    }
  };

  const handleRejectReturn = async (itemId: string) => {
    if (!order) return;
    const result = await Swal.fire({
      title: 'Reject Return Request',
      input: 'text',
      inputLabel: 'Rejection Note (optional)',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Reject Return',
    });
    if (!result.isConfirmed) return;

    try {
      const res = await adminService.rejectReturn(
        order.orderId,
        itemId,
        result.value ? String(result.value) : undefined,
      );
      if (res.success) {
        showToast('Return rejected', 'success');
        await loadOrder();
      } else {
        showToast(res.message || 'Rejection failed', 'error');
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Rejection failed'), 'error');
    }
  };

  return (
    <AdminLayout breadcrumbs={breadcrumbs}>
      {loading || !order ? (
        <LoadingSpinner message="Loading order details..." />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link
                to="/admin/orders"
                className="w-10 h-10 flex items-center justify-center bg-white rounded-full border border-gray-200 text-gray-500 hover:text-gray-900"
              >
                <i className="fas fa-arrow-left" />
              </Link>
              <div>
                <h1 className="text-2xl font-black text-gray-900">
                  Order #{order.orderId}
                </h1>
                <p className="text-xs text-gray-400 font-bold">
                  {formatDate(order.createdAt)}
                </p>
              </div>
            </div>

            <span className="px-4 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-black uppercase">
              {order.status}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm text-sm space-y-2">
              <h2 className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                Transaction
              </h2>
              <p className="font-bold text-gray-900">
                Payable: {formatCurrency(order.finalPayable ?? order.total)}
              </p>
              {order.paymentId && (
                <p className="text-xs text-gray-500 break-all">Payment ID: {order.paymentId}</p>
              )}
            </div>

            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm text-sm space-y-1">
              <h2 className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                Customer
              </h2>
              <p className="font-bold text-gray-900">{order.user?.name || 'Reader'}</p>
              <p className="text-xs text-gray-500">{order.user?.email}</p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm text-sm space-y-1">
              <h2 className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                Shipping Address
              </h2>
              {order.address ? (
                <>
                  <p className="font-bold text-gray-900">{order.address.houseName}</p>
                  <p className="text-xs text-gray-500">
                    {order.address.street}, {order.address.district},{' '}
                    {order.address.state || 'Kerala'} - {order.address.pincode}
                  </p>
                </>
              ) : (
                <p className="text-xs text-gray-500">Unavailable</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-lg font-black text-gray-900 uppercase">Order Manifest</h2>

            <div className="divide-y divide-gray-100">
              {order.items.map((item) => {
                const locked =
                  item.status === 'cancelled' ||
                  item.status === 'returned' ||
                  item.status === 'delivered';

                return (
                  <div key={item._id} className="py-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start sm:items-center gap-4 flex-1 min-w-0">
                        <img
                          src={resolveImageUrl(
                            Array.isArray(item.productImage)
                              ? item.productImage[0]
                              : item.productImage,
                            FALLBACK_BOOK_IMAGE,
                          )}
                          alt={item.productName}
                          className="w-16 h-20 object-cover rounded-xl bg-gray-100 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-gray-900 line-clamp-2 break-words">
                            {item.productName}
                          </p>
                          <p className="text-xs text-gray-500">
                            Qty: {item.quantity} × {formatCurrency(item.unitPrice)} ={' '}
                            <span className="font-bold text-gray-800">
                              {formatCurrency(item.subtotal)}
                            </span>
                          </p>
                          <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 text-[10px] font-black uppercase">
                            {item.status}
                          </span>
                        </div>
                      </div>

                      {!locked && (
                        <div className="flex flex-wrap gap-2">
                          {item.status !== 'shipped' && (
                            <button
                              type="button"
                              onClick={() => void handleUpdateItemStatus(item._id, 'shipped')}
                              className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100 cursor-pointer"
                            >
                              Mark Shipped
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleUpdateItemStatus(item._id, 'delivered')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 cursor-pointer"
                          >
                            Mark Delivered
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleUpdateItemStatus(item._id, 'cancelled')}
                            className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100 cursor-pointer"
                          >
                            Cancel Item
                          </button>
                        </div>
                      )}
                    </div>

                    {item.returnStatus && item.returnStatus !== 'none' && (
                      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div>
                          <p className="font-black uppercase text-amber-800">
                            Return Status: {item.returnStatus}
                          </p>
                          {item.returnReason && (
                            <p className="text-amber-700 mt-1">Reason: {item.returnReason}</p>
                          )}
                        </div>
                        {item.returnStatus === 'requested' && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => void handleApproveReturn(item._id)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRejectReturn(item._id)}
                              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
