import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BlogCard } from '../../components/blogs/BlogCard';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { BlogLayout } from '../../components/layout/BlogLayout';
import { useUI } from '../../context/UIContext';
import { extractErrorMessage } from '../../services/api';
import { blogService } from '../../services/blog.service';
import type { BlogItem } from '../../types/blog.types';

export function SavedBlogsPage() {
  const { showToast } = useUI();
  const [blogs, setBlogs] = useState<BlogItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSaved = useCallback(async () => {
    try {
      const res = await blogService.getSavedBlogs();
      setBlogs(res.blogs ?? []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load saved stories'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadSaved);
  }, [loadSaved]);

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
      if (res.success && !res.saved) {
        setBlogs((prev) => prev.filter((item) => item._id !== blogId));
        showToast('Removed from saved library', 'success');
      }
    } catch {
      showToast('Failed to update library', 'error');
    }
  };

  return (
    <BlogLayout pageTitle="Saved Library">
      <div className="max-w-3xl mx-auto space-y-5">
        {loading ? (
          <LoadingSpinner message="Loading saved stories..." />
        ) : blogs.length === 0 ? (
          <EmptyState
            iconClass="far fa-bookmark"
            title="No saved stories yet"
            description="Bookmark stories you want to read later."
            action={
              <Link
                to="/blog"
                className="inline-block px-5 py-2.5 rounded-full bg-gray-900 text-white text-sm font-bold"
              >
                Explore Stories
              </Link>
            }
          />
        ) : (
          blogs.map((blog) => (
            <BlogCard
              key={blog._id}
              blog={{ ...blog, isSaved: blog.isSaved ?? true }}
              onToggleLike={(id) => void handleToggleLike(id)}
              onToggleSave={(id) => void handleToggleSave(id)}
            />
          ))
        )}
      </div>
    </BlogLayout>
  );
}
