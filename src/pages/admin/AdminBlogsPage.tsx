import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '../../app/hooks';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useUI } from '../../context/UIContext';
import { setAdminAuthenticated } from '../../features/auth/authSlice';
import { adminService } from '../../services/admin.service';
import { extractErrorMessage, isUnauthorizedError } from '../../services/api';
import type { BlogItem } from '../../types/blog.types';
import { formatDate } from '../../utils/formatters';

export function AdminBlogsPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { showToast } = useUI();

  const [blogs, setBlogs] = useState<BlogItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAllBlogs = useCallback(async () => {
    try {
      const res = await adminService.getBlogs();
      setBlogs(res.blogs ?? []);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        dispatch(setAdminAuthenticated(false));
        navigate('/admin/login', { replace: true });
      } else {
        showToast(extractErrorMessage(err, 'Failed to load blogs'), 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [dispatch, navigate, showToast]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      void Promise.resolve().then(loadAllBlogs);
      return;
    }

    const timeout = window.setTimeout(() => {
      setLoading(true);
      adminService
        .searchBlogs(trimmed)
        .then((res) => setBlogs(res.blogs ?? []))
        .catch(() => showToast('Blog search failed', 'error'))
        .finally(() => setLoading(false));
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [searchQuery, loadAllBlogs, showToast]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">
              Content Moderation Feed
            </h1>
            <p className="text-xs font-bold text-gray-400 uppercase mt-1">
              Review reader stories and community comments
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search stories..."
              className="w-full pl-9 pr-9 py-2.5 border border-gray-200 rounded-xl text-sm"
            />
            <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <i className="fas fa-times text-xs" />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading community stories..." />
        ) : blogs.length === 0 ? (
          <EmptyState iconClass="fas fa-blog" title="No stories matched" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {blogs.map((blog) => (
              <div
                key={blog._id}
                className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-black flex items-center justify-center text-xs">
                        {(blog.author?.name || 'R').charAt(0).toUpperCase()}
                      </div>
                      <span className="text-xs font-bold text-gray-700">
                        {blog.author?.name || 'Reader'}
                      </span>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                        blog.isBlocked
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {blog.isBlocked ? 'Blocked' : 'Published'}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-gray-900 line-clamp-2">{blog.title}</h2>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-gray-100 text-xs">
                  <div className="flex items-center gap-4 text-gray-500 font-semibold">
                    <span>
                      <i className="fas fa-heart text-rose-400 mr-1" />
                      {blog.likeCount ?? 0}
                    </span>
                    <span>
                      <i className="fas fa-comment text-indigo-400 mr-1" />
                      {blog.commentCount ?? 0}
                    </span>
                    <span>{formatDate(blog.createdAt)}</span>
                  </div>

                  <Link
                    to={`/admin/blogs/${blog._id}`}
                    className="px-4 py-1.5 rounded-xl bg-indigo-50 text-indigo-600 font-bold hover:bg-indigo-100"
                  >
                    Manage Activity
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
