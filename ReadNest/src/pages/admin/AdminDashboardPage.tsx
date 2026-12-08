import Chart from 'chart.js/auto';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAppDispatch } from '../../app/hooks';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useUI } from '../../context/UIContext';
import { setAdminAuthenticated } from '../../features/auth/authSlice';
import { adminService } from '../../services/admin.service';
import { extractErrorMessage, isUnauthorizedError } from '../../services/api';
import type { AdminDashboardResponse } from '../../types/admin.types';
import { formatCurrency, formatDate } from '../../utils/formatters';

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { showToast } = useUI();
  const [searchParams, setSearchParams] = useSearchParams();

  const filter = searchParams.get('filter') || 'month';
  const start = searchParams.get('start') || '';
  const end = searchParams.get('end') || '';
  const page = Number(searchParams.get('page')) || 1;

  const [selectedFilter, setSelectedFilter] = useState(filter);
  const [startInput, setStartInput] = useState(start);
  const [endInput, setEndInput] = useState(end);
  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const startDateInputRef = useRef<HTMLInputElement | null>(null);
  const endDateInputRef = useRef<HTMLInputElement | null>(null);
  const doughnutCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const salesCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await adminService.getDashboard({
        filter,
        start: start || undefined,
        end: end || undefined,
        page,
      });
      dispatch(setAdminAuthenticated(true));
      setData(res);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        dispatch(setAdminAuthenticated(false));
        navigate('/admin/login', { replace: true });
      } else {
        showToast(extractErrorMessage(err, 'Failed to load dashboard'), 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [filter, start, end, page, dispatch, navigate, showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadDashboard);
  }, [loadDashboard]);

  useEffect(() => {
    if (!data || !doughnutCanvasRef.current || !salesCanvasRef.current) return;

    const doughnutChart = new Chart(doughnutCanvasRef.current, {
      type: 'doughnut',
      data: {
        labels: ['Net Sales', 'Discounts'],
        datasets: [
          {
            data: [
              data.filtered.netSales || 0,
              data.filtered.discountAmount || 0,
            ],
            backgroundColor: ['#4f46e5', '#f43f5e'],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
      },
    });

    const salesChart = new Chart(salesCanvasRef.current, {
      type: 'bar',
      data: {
        labels: data.chartLabels,
        datasets: [
          {
            label: 'Revenue (₹)',
            data: data.chartValues,
            backgroundColor: '#4f46e5',
            borderRadius: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
      },
    });

    return () => {
      doughnutChart.destroy();
      salesChart.destroy();
    };
  }, [data]);

  const applyFilterParams = (nextFilter: string, nextStart: string, nextEnd: string) => {
    const next = new URLSearchParams();
    next.set('filter', nextFilter);
    if (nextFilter === 'custom') {
      if (nextStart) next.set('start', nextStart);
      if (nextEnd) next.set('end', nextEnd);
    }
    setSearchParams(next);
  };

  const handleFilterChange = (nextFilter: string) => {
    setSelectedFilter(nextFilter);
    if (nextFilter !== 'custom') {
      setStartInput('');
      setEndInput('');
      applyFilterParams(nextFilter, '', '');
      return;
    }

    if (startInput && endInput) {
      if (startInput > endInput) {
        showToast('Start date cannot be later than end date', 'error');
        return;
      }
      applyFilterParams('custom', startInput, endInput);
      return;
    }

    setTimeout(() => {
      if (!startInput) {
        startDateInputRef.current?.focus();
      } else {
        endDateInputRef.current?.focus();
      }
    }, 0);
  };

  const handleDateChange = (field: 'start' | 'end', value: string) => {
    const nextStart = field === 'start' ? value : startInput;
    const nextEnd = field === 'end' ? value : endInput;

    setSelectedFilter('custom');
    if (field === 'start') {
      setStartInput(value);
    } else {
      setEndInput(value);
    }

    if (nextStart && nextEnd) {
      if (nextStart > nextEnd) {
        showToast('Start date cannot be later than end date', 'error');
        return;
      }
      applyFilterParams('custom', nextStart, nextEnd);
    }
  };

  const validateCustomRangeForAction = (): boolean => {
    if (selectedFilter !== 'custom') return true;
    if (!startInput || !endInput) {
      showToast('Please choose both Start Date and End Date for Custom Range', 'error');
      if (!startInput) {
        startDateInputRef.current?.focus();
      } else {
        endDateInputRef.current?.focus();
      }
      return false;
    }
    if (startInput > endInput) {
      showToast('Start date cannot be later than end date', 'error');
      return false;
    }
    return true;
  };

  const handleRefreshSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validateCustomRangeForAction()) return;
    applyFilterParams(selectedFilter, startInput, endInput);
  };

  return (
    <AdminLayout breadcrumbs={data?.breadcrumbs ?? []}>
      {loading || !data ? (
        <LoadingSpinner fullPage message="Loading analytics..." />
      ) : (
        <>
          {/* Top Stats Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                  <i className="fas fa-trophy" />
                </div>
                <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                  Top 5 Products
                </h3>
              </div>
              <ul className="space-y-4">
                {data.topProducts.map((p, idx) => (
                  <li key={`${p.name}-${idx}`} className="flex justify-between items-center gap-2 text-sm">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="w-6 h-6 shrink-0 flex items-center justify-center rounded-full bg-gray-50 text-[10px] font-black text-gray-400">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-gray-700 truncate">
                        {p.name}
                      </span>
                    </div>
                    <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-lg font-black text-[10px] shrink-0">
                      {p.sold} Sold
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                  <i className="fas fa-tags" />
                </div>
                <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                  Top Genres
                </h3>
              </div>
              <ul className="space-y-4">
                {data.topCategories.map((c, idx) => {
                  const maxSold = data.topCategories[0]?.sold || 1;
                  return (
                    <li key={`${c.name}-${idx}`} className="flex justify-between items-center text-sm">
                      <span className="font-bold text-gray-700 uppercase tracking-tighter text-xs">
                        {c.name}
                      </span>
                      <div className="h-2 w-24 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-400"
                          style={{ width: `${(c.sold / maxSold) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs font-black text-gray-400">{c.sold}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="bg-indigo-900 rounded-[2.5rem] shadow-xl p-8 text-white relative overflow-hidden">
              <div className="relative z-10">
                <h3 className="text-[10px] font-black text-indigo-300 uppercase tracking-widest mb-4">
                  Top Payment Channel
                </h3>
                <h2 className="text-3xl font-black tracking-tighter mb-2">
                  {data.topPaymentMethod?.method || 'Razorpay'}
                </h2>
                <p className="text-indigo-200 text-xs font-medium opacity-70">
                  Total Volume: {data.topPaymentMethod?.count || 0} Txns
                </p>
                <div className="mt-8 pt-8 border-t border-white/10 flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest">
                    Gateway Health
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
              </div>
              <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full" />
            </div>
          </div>

          {/* Lifetime KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">
                Customers
              </p>
              <h3 className="text-3xl font-black text-gray-900 tracking-tighter">
                {data.totalCustomers}
              </h3>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">
                All-Time Orders
              </p>
              <h3 className="text-3xl font-black text-gray-900 tracking-tighter">
                {data.lifetime.totalOrders}
              </h3>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
              <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-2">
                Lifetime Sales
              </p>
              <h3 className="text-3xl font-black text-gray-900 tracking-tighter">
                {formatCurrency(data.lifetime.totalSales)}
              </h3>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
              <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest mb-2">
                Total Savings
              </p>
              <h3 className="text-3xl font-black text-gray-900 tracking-tighter">
                {formatCurrency(data.lifetime.totalDiscount)}
              </h3>
            </div>
          </div>

          {/* Sales Engine */}
          <div className="bg-white rounded-[2.5rem] shadow-xl shadow-indigo-900/5 border border-white p-6 sm:p-10 mb-10">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
              <div>
                <h2 className="text-2xl font-black text-gray-900 tracking-tight uppercase">
                  Sales Engine
                </h2>
                <p className="text-gray-400 text-xs font-bold mt-1 uppercase">
                  Configure and export financial reports
                </p>
              </div>
              <div className="flex gap-3">
                <a
                  href={adminService.getSalesReportPdfUrl({
                    filter: selectedFilter,
                    start: selectedFilter === 'custom' ? startInput : undefined,
                    end: selectedFilter === 'custom' ? endInput : undefined,
                  })}
                  onClick={(e) => {
                    if (!validateCustomRangeForAction()) {
                      e.preventDefault();
                    }
                  }}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-rose-50 text-rose-600 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-600 hover:text-white transition-all shadow-sm"
                >
                  Export PDF
                </a>
                <a
                  href={adminService.getSalesReportExcelUrl({
                    filter: selectedFilter,
                    start: selectedFilter === 'custom' ? startInput : undefined,
                    end: selectedFilter === 'custom' ? endInput : undefined,
                  })}
                  onClick={(e) => {
                    if (!validateCustomRangeForAction()) {
                      e.preventDefault();
                    }
                  }}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-emerald-50 text-emerald-600 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
                >
                  Export Excel
                </a>
              </div>
            </div>

            <form
              onSubmit={handleRefreshSubmit}
              className="mb-10 p-6 bg-gray-50 rounded-3xl border border-gray-100 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-gray-400 uppercase ml-1">
                    Period
                  </label>
                  <select
                    value={selectedFilter}
                    onChange={(e) => handleFilterChange(e.target.value)}
                    className="w-full bg-white rounded-xl p-3 font-bold text-xs text-gray-700 outline-none focus:ring-2 focus:ring-indigo-500 border border-gray-200"
                  >
                    <option value="today">Today</option>
                    <option value="week">Last 7 Days</option>
                    <option value="month">This Month</option>
                    <option value="year">This Year</option>
                    <option value="custom">Custom Range</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-gray-400 uppercase ml-1">
                    Start Date {selectedFilter === 'custom' && <span className="text-rose-500">*</span>}
                  </label>
                  <input
                    ref={startDateInputRef}
                    type="date"
                    value={startInput}
                    max={endInput || undefined}
                    required={selectedFilter === 'custom'}
                    onChange={(e) => handleDateChange('start', e.target.value)}
                    className={`w-full bg-white rounded-xl p-3 font-bold text-xs text-gray-700 outline-none border transition ${
                      selectedFilter === 'custom' && !startInput
                        ? 'border-indigo-400 ring-2 ring-indigo-100'
                        : 'border-gray-200 focus:ring-2 focus:ring-indigo-500'
                    }`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-gray-400 uppercase ml-1">
                    End Date {selectedFilter === 'custom' && <span className="text-rose-500">*</span>}
                  </label>
                  <input
                    ref={endDateInputRef}
                    type="date"
                    value={endInput}
                    min={startInput || undefined}
                    required={selectedFilter === 'custom'}
                    onChange={(e) => handleDateChange('end', e.target.value)}
                    className={`w-full bg-white rounded-xl p-3 font-bold text-xs text-gray-700 outline-none border transition ${
                      selectedFilter === 'custom' && !endInput
                        ? 'border-indigo-400 ring-2 ring-indigo-100'
                        : 'border-gray-200 focus:ring-2 focus:ring-indigo-500'
                    }`}
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg hover:bg-indigo-700 transition cursor-pointer"
                  >
                    Refresh Data
                  </button>
                </div>
              </div>

              {selectedFilter === 'custom' && (!startInput || !endInput) && (
                <p className="text-xs font-semibold text-indigo-600 ml-1">
                  Custom range selected — please choose both Start Date and End Date to filter and export reports.
                </p>
              )}
            </form>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-gray-50/50 p-6 rounded-3xl border border-gray-100">
                <p className="text-[9px] font-black text-gray-400 uppercase mb-1">Orders</p>
                <p className="text-xl font-black text-gray-800">{data.filtered.ordersCount}</p>
              </div>
              <div className="bg-gray-50/50 p-6 rounded-3xl border border-gray-100">
                <p className="text-[9px] font-black text-gray-400 uppercase mb-1">
                  Gross Amount
                </p>
                <p className="text-xl font-black text-gray-800">
                  {formatCurrency(data.filtered.orderAmount)}
                </p>
              </div>
              <div className="bg-gray-50/50 p-6 rounded-3xl border border-gray-100">
                <p className="text-[9px] font-black text-rose-400 uppercase mb-1">Deduction</p>
                <p className="text-xl font-black text-rose-600">
                  {formatCurrency(data.filtered.discountAmount)}
                </p>
              </div>
              <div className="bg-emerald-50/50 p-6 rounded-3xl border border-emerald-100">
                <p className="text-[9px] font-black text-emerald-400 uppercase mb-1">
                  Net Realization
                </p>
                <p className="text-xl font-black text-emerald-600">
                  {formatCurrency(data.filtered.netSales)}
                </p>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
            <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 p-8 flex flex-col items-center">
              <h2 className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] mb-8">
                Revenue Composition
              </h2>
              <div className="w-64 h-64 relative">
                <canvas ref={doughnutCanvasRef} />
              </div>
              <div className="flex gap-8 mt-8">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 bg-indigo-600 rounded-full" />
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                    Net Sales
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 bg-rose-500 rounded-full" />
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                    Discounts
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 p-8">
              <h2 className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] mb-8">
                Sales Velocity
              </h2>
              <div className="h-64">
                <canvas ref={salesCanvasRef} />
              </div>
            </div>
          </div>

          {/* Transaction Log */}
          <div className="bg-white rounded-[2.5rem] shadow-xl shadow-indigo-900/5 border border-white overflow-hidden mb-10">
            <div className="p-8 border-b border-gray-50 bg-gray-50/50">
              <h2 className="text-lg font-black text-gray-900 tracking-tight uppercase">
                Transaction Log
              </h2>
              <p className="text-gray-400 text-[10px] font-bold mt-1 uppercase tracking-widest">
                Detailed order breakdown for active period
              </p>
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-900 text-white text-[10px] font-black uppercase tracking-widest">
                    <th className="px-8 py-5">Index</th>
                    <th className="px-8 py-5">Customer</th>
                    <th className="px-8 py-5">Product Details</th>
                    <th className="px-8 py-5">Qty</th>
                    <th className="px-8 py-5">Timestamp</th>
                    <th className="px-8 py-5 text-right">Net Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {data.salesRows.map((row, idx) => (
                    <tr key={`${row.username}-${idx}`} className="hover:bg-indigo-50/30 transition-colors">
                      <td className="px-8 py-6 text-[10px] font-black text-gray-400">
                        #{(data.pagination.current - 1) * data.pagination.limit + idx + 1}
                      </td>
                      <td className="px-8 py-6 font-black text-gray-700 text-sm">
                        {row.username}
                      </td>
                      <td className="px-8 py-6">
                        <p className="text-sm font-bold text-gray-800 truncate max-w-[200px]">
                          {row.product}
                        </p>
                      </td>
                      <td className="px-8 py-6 text-sm font-black text-gray-400">
                        x{row.quantity}
                      </td>
                      <td className="px-8 py-6 text-xs text-gray-500 font-medium">
                        {formatDate(row.date)}
                      </td>
                      <td className="px-8 py-6 text-right font-black text-indigo-600">
                        ₹{Number(row.amount).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {data.pagination.total > 1 && (
              <div className="p-8 border-t border-gray-50 bg-gray-50/50 flex justify-center sm:justify-end gap-2">
                {Array.from({ length: data.pagination.total }, (_, idx) => idx + 1).map(
                  (pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => {
                        const next = new URLSearchParams(searchParams);
                        next.set('page', String(pageNum));
                        setSearchParams(next);
                      }}
                      className={`w-10 h-10 flex items-center justify-center rounded-xl font-bold text-xs transition-all cursor-pointer ${
                        data.pagination.current === pageNum
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'
                          : 'bg-white text-gray-400 border border-gray-100 hover:bg-gray-50'
                      }`}
                    >
                      {pageNum}
                    </button>
                  ),
                )}
              </div>
            )}
          </div>
        </>
      )}
    </AdminLayout>
  );
}
