import { useCallback, useEffect, useState } from 'react';
import { BlogCard } from '../../components/blogs/BlogCard';
import { ShareModal } from '../../components/blogs/ShareModal';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { BlogLayout } from '../../components/layout/BlogLayout';
import { useUI } from '../../context/UIContext';
import { extractErrorMessage } from '../../services/api';
import { blogService } from '../../services/blog.service';
import type { BlogItem } from '../../types/blog.types';

export function BlogFeedPage() {
  const { showToast } = useUI();
  const [blogs, setBlogs] = useState<BlogItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [shareTarget, setShareTarget] = useState<BlogItem | null>(null);

  const fetchAllBlogs = useCallback(async () => {
    try {
      const res = await blogService.getBlogs();
      setBlogs(res.blogs ?? []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load blogs'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      void Promise.resolve().then(fetchAllBlogs);
      return;
    }

    const timeout = window.setTimeout(() => {
      setLoading(true);
      blogService
        .searchBlogs(trimmed)
        .then((res) => setBlogs(res.blogs ?? []))
        .catch(() => showToast('Search failed', 'error'))
        .finally(() => setLoading(false));
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [searchQuery, fetchAllBlogs, showToast]);

  const handleToggleLike = async (blogId: string) => {
    try {
      const res = await blogService.toggleLike(blogId);
      setBlogs((prev) =>
        prev.map((item) =>
          item._id === blogId
            ? {
                ...item,
                userLiked: res.liked,
                likeCount: (item.likeCount ?? 0) + (res.liked ? 1 : -1),
              }
            : item,
        ),
      );
    } catch {
      showToast('Failed to update like', 'error');
    }
  };

  const handleToggleSave = async (blogId: string) => {
    try {
      const res = await blogService.toggleSave(blogId);
      if (res.success) {
        setBlogs((prev) =>
          prev.map((item) =>
            item._id === blogId ? { ...item, isSaved: Boolean(res.saved) } : item,
          ),
        );
        showToast(res.saved ? 'Saved to library' : 'Removed from library', 'success');
      }
    } catch {
      showToast('Failed to save story', 'error');
    }
  };

  return (
    <BlogLayout
      pageTitle="ReadNest Stories"
      showSearch
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onClearSearch={() => setSearchQuery('')}
    >
      <div className="max-w-3xl mx-auto space-y-5">
        {loading ? (
          <LoadingSpinner message="Loading stories..." />
        ) : blogs.length === 0 ? (
          <EmptyState
            iconClass="fas fa-newspaper"
            title="No stories found"
            description={
              searchQuery
                ? 'Try a different keyword or clear search.'
                : 'Be the first reader to publish a story!'
            }
          />
        ) : (
          blogs.map((blog) => (
            <BlogCard
              key={blog._id}
              blog={blog}
              onToggleLike={(id) => void handleToggleLike(id)}
              onToggleSave={(id) => void handleToggleSave(id)}
              onShare={(item) => setShareTarget(item)}
            />
          ))
        )}
      </div>

      <ShareModal
        isOpen={Boolean(shareTarget)}
        title={shareTarget?.title ?? ''}
        url={shareTarget ? `${window.location.origin}/blogs/${shareTarget._id}` : ''}
        onClose={() => setShareTarget(null)}
      />
    </BlogLayout>
  );
}
