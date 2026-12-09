import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useAppDispatch } from '../../app/hooks';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { useUI } from '../../context/UIContext';
import { setAdminAuthenticated } from '../../features/auth/authSlice';
import { adminService } from '../../services/admin.service';
import { extractErrorMessage, isUnauthorizedError } from '../../services/api';
import type { AdminBlogDetailsResponse } from '../../types/admin.types';
import { formatDate } from '../../utils/formatters';

const sanitizeHtml = (html: string): string => {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '');
};

export function AdminBlogDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { showToast } = useUI();

  const [data, setData] = useState<AdminBlogDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    try {
      const res = await adminService.getBlogDetails(id);
      setData(res);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        dispatch(setAdminAuthenticated(false));
        navigate('/admin/login', { replace: true });
      } else {
        showToast(extractErrorMessage(err, 'Blog not found'), 'error');
        navigate('/admin/blogs', { replace: true });
      }
    } finally {
      setLoading(false);
    }
  }, [id, dispatch, navigate, showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadDetails);
  }, [loadDetails]);

  const handleToggleBlock = async () => {
    if (!data?.blog) return;
    try {
      const res = await adminService.toggleBlockBlog(data.blog._id);
      if (res.success) {
        setData((prev) =>
          prev
            ? {
                ...prev,
                blog: { ...prev.blog, isBlocked: Boolean(res.isBlocked) },
              }
            : prev,
        );
        showToast(
          res.isBlocked ? 'Blog restricted' : 'Blog unblocked',
          'success',
        );
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update blog status'), 'error');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    const confirm = await Swal.fire({
      title: 'Delete Comment?',
      text: 'This user comment will be removed.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Delete',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await adminService.deleteComment(commentId);
      if (res.success) {
        showToast('Comment removed', 'success');
        await loadDetails();
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete comment'), 'error');
    }
  };

  return (
    <AdminLayout>
      {loading || !data ? (
        <LoadingSpinner message="Loading blog activity..." />
      ) : (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-4 py-2 rounded-xl bg-white border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              <i className="fas fa-arrow-left mr-2" /> Back
            </button>

            <button
              type="button"
              onClick={() => void handleToggleBlock()}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer ${
                data.blog.isBlocked
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-rose-600 text-white hover:bg-rose-700'
              }`}
            >
              {data.blog.isBlocked ? 'Unblock Blog' : 'Restrict Blog'}
            </button>
          </div>

          <article className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-100 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-gray-900">
                  {data.blog.author?.name || 'Reader'}
                </p>
                <p className="text-xs text-gray-400">{formatDate(data.blog.createdAt)}</p>
              </div>
              <span className="text-xs font-bold text-rose-500">
                <i className="fas fa-heart mr-1" />
                {data.likeCount} Likes
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-gray-900">{data.blog.title}</h1>

            <div
              className="prose prose-sm max-w-none text-gray-700 leading-relaxed"
              dangerouslySetInnerHTML={{
                __html: sanitizeHtml(data.blog.content ?? ''),
              }}
            />
          </article>

          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-base font-black uppercase text-gray-900">
              User Discussions ({data.comments.length})
            </h2>

            {data.comments.length === 0 ? (
              <p className="text-sm text-gray-500">No comments on this story.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {data.comments.map((c) => (
                  <div key={c._id} className="py-4 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-gray-900">
                        {c.user?.name || 'Reader'}
                      </p>
                      <p className="text-xs text-gray-400 mb-1">
                        {formatDate(c.createdAt)}
                      </p>
                      <p className="text-sm text-gray-700">{c.comment}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteComment(c._id)}
                      className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100 shrink-0 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </AdminLayout>
  );
}
