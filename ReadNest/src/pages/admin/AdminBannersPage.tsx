import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useAppDispatch } from '../../app/hooks';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Pagination } from '../../components/common/Pagination';
import { StatusBanner } from '../../components/common/StatusBanner';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useUI } from '../../context/UIContext';
import { setAdminAuthenticated } from '../../features/auth/authSlice';
import { adminService } from '../../services/admin.service';
import { extractErrorMessage, isUnauthorizedError } from '../../services/api';
import type { AdminBanner } from '../../types/admin.types';
import type { BreadcrumbItem } from '../../types/user.types';
import { FALLBACK_BANNER_IMAGE, formatDate, resolveImageUrl } from '../../utils/formatters';

export function AdminBannersPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { showToast } = useUI();
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('search') || '';
  const currentPage = Number(searchParams.get('page')) || 1;
  const statusQuery = searchParams.get('status');

  const [searchInput, setSearchInput] = useState(search);
  const [banners, setBanners] = useState<AdminBanner[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadBanners = useCallback(async () => {
    try {
      const res = await adminService.getBanners({
        page: currentPage,
        search: search || undefined,
      });
      setBanners(res.data ?? []);
      setTotalPages(res.totalPages ?? 1);
      setBreadcrumbs(res.breadcrumbs ?? []);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        dispatch(setAdminAuthenticated(false));
        navigate('/admin/login', { replace: true });
      } else {
        showToast(extractErrorMessage(err, 'Failed to load banners'), 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [currentPage, search, dispatch, navigate, showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadBanners);
  }, [loadBanners]);

  const handleDelete = async (id: string) => {
    const confirm = await Swal.fire({
      title: 'Delete Banner?',
      text: 'This promotional banner will be permanently removed.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Delete',
    });
    if (!confirm.isConfirmed) return;

    try {
      await adminService.deleteBanner(id);
      showToast('Banner deleted', 'success');
      await loadBanners();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete banner'), 'error');
    }
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (searchInput.trim()) next.set('search', searchInput.trim());
    setSearchParams(next);
  };

  return (
    <AdminLayout breadcrumbs={breadcrumbs}>
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">
              Banners
            </h1>
            <p className="text-xs font-bold text-gray-400 uppercase mt-1">
              Manage homepage promotional campaigns
            </p>
          </div>
          <Link
            to="/admin/banner/addBanner"
            className="px-5 py-3 rounded-2xl bg-indigo-600 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition text-center"
          >
            + Add Banner
          </Link>
        </div>

        {statusQuery && (
          <StatusBanner type="success" message={`Banner ${statusQuery} successfully.`} />
        )}

        <form onSubmit={handleSearch} className="flex gap-2 max-w-md">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search banners..."
            className="flex-1 border border-gray-200 rounded-xl px-4 py-2 text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-bold uppercase cursor-pointer"
          >
            Search
          </button>
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setSearchParams({});
              }}
              className="px-3 py-2 rounded-xl bg-gray-100 text-xs font-bold cursor-pointer"
            >
              Clear
            </button>
          )}
        </form>

        {loading ? (
          <LoadingSpinner message="Loading banners..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-900 text-white text-[10px] font-black uppercase tracking-widest">
                  <th className="px-6 py-4 rounded-l-xl">Visual</th>
                  <th className="px-6 py-4">Campaign</th>
                  <th className="px-6 py-4">Duration</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right rounded-r-xl">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {banners.map((banner) => (
                  <tr key={banner._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <img
                        src={resolveImageUrl(banner.bannerImage, FALLBACK_BANNER_IMAGE)}
                        alt={banner.title}
                        className="w-28 h-14 object-cover rounded-xl bg-gray-100"
                      />
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-900">{banner.title}</td>
                    <td className="px-6 py-4 text-xs text-gray-500">
                      {formatDate(banner.startDate)} → {formatDate(banner.endDate)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          banner.status === 'ACTIVE'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {banner.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <Link
                        to={`/admin/banner/updateBanner?id=${banner._id}`}
                        className="inline-block px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-600 text-xs font-bold hover:bg-indigo-100"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleDelete(banner._id)}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100 cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={(page) => {
            const next = new URLSearchParams(searchParams);
            next.set('page', String(page));
            setSearchParams(next);
          }}
        />
      </div>
    </AdminLayout>
  );
}
