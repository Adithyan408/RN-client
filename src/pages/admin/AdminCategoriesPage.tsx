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
import type { Category } from '../../types/book.types';
import type { BreadcrumbItem } from '../../types/user.types';

export function AdminCategoriesPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { showToast } = useUI();
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('search') || '';
  const currentPage = Number(searchParams.get('page')) || 1;
  const statusQuery = searchParams.get('status');

  const [searchInput, setSearchInput] = useState(search);
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [limit, setLimit] = useState(4);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCategories = useCallback(async () => {
    try {
      const res = await adminService.getCategories({
        page: currentPage,
        search: search || undefined,
      });
      setCategories(res.data ?? []);
      setTotalPages(res.totalPages ?? 1);
      setLimit(res.limit ?? 4);
      setBreadcrumbs(res.breadcrumbs ?? []);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        dispatch(setAdminAuthenticated(false));
        navigate('/admin/login', { replace: true });
      } else {
        showToast(extractErrorMessage(err, 'Failed to load categories'), 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [currentPage, search, dispatch, navigate, showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadCategories);
  }, [loadCategories]);

  const handleToggleListing = async (cat: Category) => {
    try {
      if (cat.isListed !== false) {
        await adminService.unlistCategory(cat._id, currentPage);
      } else {
        await adminService.listCategory(cat._id, currentPage);
      }
      showToast('Category visibility updated', 'success');
      await loadCategories();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update category'), 'error');
    }
  };

  const handleDelete = async (id: string) => {
    const confirm = await Swal.fire({
      title: 'Delete Category?',
      text: 'This category will be removed permanently.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Delete',
    });
    if (!confirm.isConfirmed) return;

    try {
      await adminService.deleteCategory(id);
      showToast('Category deleted', 'success');
      await loadCategories();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete category'), 'error');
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
              Categories
            </h1>
            <p className="text-xs font-bold text-gray-400 uppercase mt-1">
              Manage book genres and category offers
            </p>
          </div>
          <Link
            to="/admin/category/addCategory"
            className="px-5 py-3 rounded-2xl bg-indigo-600 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition text-center"
          >
            + Add Category
          </Link>
        </div>

        {statusQuery && (
          <StatusBanner
            type="success"
            message={`Category ${statusQuery} successfully.`}
          />
        )}

        <form onSubmit={handleSearch} className="flex gap-2 max-w-md">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search categories..."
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
          <LoadingSpinner message="Loading categories..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-900 text-white text-[10px] font-black uppercase tracking-widest">
                  <th className="px-6 py-4 rounded-l-xl">#</th>
                  <th className="px-6 py-4">Genre / Label</th>
                  <th className="px-6 py-4">Visibility</th>
                  <th className="px-6 py-4 text-right rounded-r-xl">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {categories.map((cat, idx) => (
                  <tr key={cat._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-xs font-bold text-gray-400">
                      {(currentPage - 1) * limit + idx + 1}
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-900">{cat.categoryName}</td>
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={() => void handleToggleListing(cat)}
                        className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                          cat.isListed !== false
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {cat.isListed !== false ? 'Active' : 'Hidden'}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <Link
                        to={`/admin/editCategory?id=${cat._id}`}
                        className="inline-block px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-600 text-xs font-bold hover:bg-indigo-100"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleDelete(cat._id)}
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
