import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { useAppSelector } from '../../app/hooks';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { BlogLayout } from '../../components/layout/BlogLayout';
import { useUI } from '../../context/UIContext';
import { extractErrorMessage } from '../../services/api';
import { blogService, type BlogDetailsResponse } from '../../services/blog.service';
import { formatDate } from '../../utils/formatters';

const sanitizeHtml = (html: string): string => {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '');
};

export function BlogDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useUI();
  const currentUser = useAppSelector((state) => state.auth.user);

  const [data, setData] = useState<BlogDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  const [editBlogOpen, setEditBlogOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [savingBlog, setSavingBlog] = useState(false);

  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState('');

  const loadBlog = useCallback(async () => {
    if (!id) return;
    try {
      const res = await blogService.getSingleBlog(id);
      setData(res);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load story'), 'error');
      navigate('/blog', { replace: true });
    } finally {
      setLoading(false);
    }
  }, [id, navigate, showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadBlog);
  }, [loadBlog]);

  const handleToggleLike = async () => {
    if (!data?.blog) return;
    try {
      const res = await blogService.toggleLike(data.blog._id);
      setData((prev) =>
        prev
          ? {
              ...prev,
              userLiked: res.liked,
              likeCount: prev.likeCount + (res.liked ? 1 : -1),
            }
          : prev,
      );
    } catch {
      showToast('Failed to update like', 'error');
    }
  };

  const handleDeleteBlog = async () => {
    if (!data?.blog) return;
    const confirm = await Swal.fire({
      title: 'Delete Story?',
      text: 'This story will be permanently deleted.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Delete',
    });
    if (!confirm.isConfirmed) return;

    try {
      await blogService.deleteBlog(data.blog._id);
      showToast('Story deleted', 'success');
      navigate('/blog');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete story'), 'error');
    }
  };

  const handleSaveBlogEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!data?.blog || !editTitle.trim() || !editContent.trim()) return;
    try {
      setSavingBlog(true);
      const res = await blogService.editBlog(data.blog._id, {
        title: editTitle.trim(),
        content: editContent,
      });
      if (res.success) {
        setEditBlogOpen(false);
        showToast('Story updated', 'success');
        await loadBlog();
      } else {
        showToast(res.message || 'Update failed', 'error');
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update story'), 'error');
    } finally {
      setSavingBlog(false);
    }
  };

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!data?.blog || !commentText.trim()) return;
    try {
      setPostingComment(true);
      const res = await blogService.addComment(data.blog._id, commentText.trim());
      if (res.success) {
        setCommentText('');
        await loadBlog();
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to add comment'), 'error');
    } finally {
      setPostingComment(false);
    }
  };

  const handleUpdateComment = async (commentId: string) => {
    if (!editingCommentText.trim()) return;
    try {
      const res = await blogService.editComment(commentId, editingCommentText.trim());
      if (res.success) {
        setEditingCommentId(null);
        setEditingCommentText('');
        await loadBlog();
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update comment'), 'error');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    const confirm = await Swal.fire({
      title: 'Delete Comment?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Delete',
    });
    if (!confirm.isConfirmed) return;

    try {
      await blogService.deleteComment(commentId);
      await loadBlog();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete comment'), 'error');
    }
  };

  const viewerId = data?.user?._id || currentUser?._id;
  const isAuthor = Boolean(viewerId && data?.blog.author?._id === viewerId);

  return (
    <BlogLayout pageTitle="Story Details" showBackButton>
      {loading || !data ? (
        <LoadingSpinner message="Loading story..." />
      ) : (
        <div className="max-w-3xl mx-auto space-y-6">
          <article className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-200 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold">
                  {(data.blog.author?.name || 'R').charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-bold text-gray-900">{data.blog.author?.name || 'Reader'}</p>
                  <p className="text-xs text-gray-400">{formatDate(data.blog.createdAt)}</p>
                </div>
              </div>

              {isAuthor && (
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      data.blog.isBlocked
                        ? 'bg-red-100 text-red-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {data.blog.isBlocked ? 'Blocked' : 'Published'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditTitle(data.blog.title);
                      setEditContent(data.blog.content ?? '');
                      setEditBlogOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-gray-100 text-gray-800 text-xs font-bold hover:bg-gray-200 cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteBlog()}
                    className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>

            <h1 className="text-xl sm:text-3xl lg:text-4xl font-black text-gray-900 mb-5 sm:mb-6 leading-tight break-words">
              {data.blog.title}
            </h1>

            <div
              className="prose prose-sm sm:prose max-w-none text-gray-700 leading-relaxed space-y-3 break-words overflow-x-auto"
              dangerouslySetInnerHTML={{
                __html: sanitizeHtml(data.blog.content ?? ''),
              }}
            />

            <div className="mt-8 pt-6 border-t border-gray-100 flex items-center gap-6">
              <button
                type="button"
                onClick={() => void handleToggleLike()}
                className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-semibold transition cursor-pointer ${
                  data.userLiked
                    ? 'border-red-200 bg-red-50 text-red-600'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                <i className={data.userLiked ? 'fas fa-heart' : 'far fa-heart'} />
                <span>{data.likeCount} Likes</span>
              </button>

              <span className="text-sm text-gray-500 font-medium">
                <i className="far fa-comment mr-1.5" />
                {data.comments.length} Comments
              </span>
            </div>
          </article>

          {/* Comments Section */}
          <section id="comments" className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-gray-900">Responses</h2>

            <form onSubmit={handleAddComment} className="space-y-3">
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a thoughtful comment..."
                className="w-full border border-gray-300 rounded-2xl p-4 text-sm focus:outline-none focus:border-gray-900"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={postingComment || !commentText.trim()}
                  className="px-5 py-2.5 rounded-full bg-gray-900 text-white text-xs font-bold hover:bg-gray-800 disabled:opacity-50 cursor-pointer"
                >
                  {postingComment ? 'Posting...' : 'Post Comment'}
                </button>
              </div>
            </form>

            <div className="divide-y divide-gray-100">
              {data.comments.length === 0 ? (
                <p className="text-sm text-gray-500 py-4 text-center">
                  No comments yet. Start the discussion!
                </p>
              ) : (
                data.comments.map((c) => {
                  const isCommentOwner = Boolean(viewerId && c.user?._id === viewerId);
                  const isEditing = editingCommentId === c._id;

                  return (
                    <div key={c._id} className="py-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-gray-900">
                          {c.user?.name || 'Reader'}
                        </span>
                        {isCommentOwner && !isEditing && (
                          <div className="flex gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCommentId(c._id);
                                setEditingCommentText(c.comment);
                              }}
                              className="text-indigo-600 font-semibold hover:underline cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteComment(c._id)}
                              className="text-red-600 font-semibold hover:underline cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            value={editingCommentText}
                            onChange={(e) => setEditingCommentText(e.target.value)}
                            className="w-full border rounded-xl p-2.5 text-sm"
                          />
                          <div className="flex gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => setEditingCommentId(null)}
                              className="px-3 py-1 rounded-lg bg-gray-100 text-xs font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleUpdateComment(c._id)}
                              className="px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-700">{c.comment}</p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      )}

      {/* Edit Blog Modal */}
      {editBlogOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900">Edit Story</h3>
              <button
                type="button"
                onClick={() => setEditBlogOpen(false)}
                className="text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <i className="fas fa-times" />
              </button>
            </div>
            <form onSubmit={handleSaveBlogEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                  className="w-full border rounded-xl px-4 py-2.5 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Story Content
                </label>
                <textarea
                  rows={8}
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  required
                  className="w-full border rounded-xl p-4 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditBlogOpen(false)}
                  className="px-4 py-2 rounded-xl border text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBlog}
                  className="px-5 py-2 rounded-xl bg-gray-900 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                >
                  {savingBlog ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </BlogLayout>
  );
}
