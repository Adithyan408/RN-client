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
import type { Category, Product } from '../../types/book.types';
import type { BreadcrumbItem } from '../../types/user.types';
import { FALLBACK_BOOK_IMAGE, resolveImageUrl } from '../../utils/formatters';

export function AdminProductsPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { showToast } = useUI();
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || '';
  const currentPage = Number(searchParams.get('page')) || 1;
  const statusQuery = searchParams.get('status');

  const [searchInput, setSearchInput] = useState(search);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProducts = useCallback(async () => {
    try {
      const res = await adminService.getProducts({
        search: search || undefined,
        category: category || undefined,
        sort: sort || undefined,
        page: currentPage,
      });
      setProducts(res.data ?? []);
      setCategories(res.categories ?? []);
      setTotalPages(res.totalPages ?? 1);
      setBreadcrumbs(res.breadcrumbs ?? []);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        dispatch(setAdminAuthenticated(false));
        navigate('/admin/login', { replace: true });
      } else {
        showToast(extractErrorMessage(err, 'Failed to load products'), 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [search, category, sort, currentPage, dispatch, navigate, showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadProducts);
  }, [loadProducts]);

  const handleToggleListing = async (product: Product) => {
    try {
      if (product.isListed !== false) {
        await adminService.unlistProduct({
          id: product._id,
          page: currentPage,
          search: search || undefined,
          category: category || undefined,
        });
      } else {
        await adminService.listProduct({
          id: product._id,
          page: currentPage,
          search: search || undefined,
          category: category || undefined,
        });
      }
      showToast('Product visibility updated', 'success');
      await loadProducts();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update visibility'), 'error');
    }
  };

  const handleDelete = async (id: string) => {
    const confirm = await Swal.fire({
      title: 'Delete Product?',
      text: 'This book will be removed from the catalog.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Delete',
    });
    if (!confirm.isConfirmed) return;

    try {
      await adminService.deleteProduct(id);
      showToast('Product deleted', 'success');
      await loadProducts();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete product'), 'error');
    }
  };

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    next.delete('page');
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    updateFilter('search', searchInput.trim());
  };

  return (
    <AdminLayout breadcrumbs={breadcrumbs}>
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">
              Master Catalog
            </h1>
            <p className="text-xs font-bold text-gray-400 uppercase mt-1">
              Inventory, pricing, and book metadata
            </p>
          </div>
          <Link
            to="/admin/products/addProducts"
            className="px-5 py-3 rounded-2xl bg-indigo-600 text-white text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition text-center"
          >
            + Add Product
          </Link>
        </div>

        {statusQuery && (
          <StatusBanner
            type={statusQuery === 'error' || statusQuery === 'notfound' ? 'error' : 'success'}
            message={`Product status: ${statusQuery}`}
          />
        )}

        <div className="flex flex-col lg:flex-row gap-3">
          <form onSubmit={handleSearch} className="flex gap-2 flex-1">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search products..."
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
                  updateFilter('search', '');
                }}
                className="px-3 py-2 rounded-xl bg-gray-100 text-xs font-bold cursor-pointer"
              >
                Clear
              </button>
            )}
          </form>

          <select
            value={category}
            onChange={(e) => updateFilter('category', e.target.value)}
            className="border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold bg-white"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat.categoryName}>
                {cat.categoryName}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold bg-white"
          >
            <option value="">Sort By</option>
            <option value="priceAsc">Price: Low to High</option>
            <option value="priceDesc">Price: High to Low</option>
            <option value="nameAsc">Name: A to Z</option>
            <option value="newest">Newest</option>
          </select>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading products..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-900 text-white text-[10px] font-black uppercase tracking-widest">
                  <th className="px-6 py-4 rounded-l-xl">Book</th>
                  <th className="px-6 py-4">Category / Language</th>
                  <th className="px-6 py-4">Inventory</th>
                  <th className="px-6 py-4">Visibility</th>
                  <th className="px-6 py-4 text-right rounded-r-xl">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {products.map((product) => (
                  <tr key={product._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3 min-w-0 max-w-xs sm:max-w-sm">
                        <img
                          src={resolveImageUrl(product.productImage?.[0], FALLBACK_BOOK_IMAGE)}
                          alt={product.productName}
                          className="w-12 h-16 object-cover rounded-lg bg-gray-100 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-gray-900 line-clamp-2 break-words">
                            {product.productName}
                          </p>
                          <p className="text-xs text-gray-500">₹{product.regularPrice}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-gray-800">{product.category}</p>
                      <p className="text-xs text-gray-400">{product.language || 'English'}</p>
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-800">{product.stock} units</td>
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={() => void handleToggleListing(product)}
                        className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                          product.isListed !== false
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {product.isListed !== false ? 'Listed' : 'Hidden'}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <Link
                        to={`/admin/updateProduct?id=${product._id}`}
                        className="inline-block px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-600 text-xs font-bold hover:bg-indigo-100"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleDelete(product._id)}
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
