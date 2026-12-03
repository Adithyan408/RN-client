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

export function MyStoriesPage() {
  const { showToast } = useUI();
  const [blogs, setBlogs] = useState<BlogItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadStories = useCallback(async () => {
    try {
      const res = await blogService.getMyStories();
      setBlogs(res.blogs ?? []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load your stories'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void Promise.resolve().then(loadStories);
  }, [loadStories]);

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
      }
    } catch {
      showToast('Failed to toggle save', 'error');
    }
  };

  return (
    <BlogLayout pageTitle="My Stories">
      <div className="max-w-3xl mx-auto space-y-5">
        {loading ? (
          <LoadingSpinner message="Loading your stories..." />
        ) : blogs.length === 0 ? (
          <EmptyState
            iconClass="fas fa-pen-nib"
            title="You haven't published any stories yet"
            description="Write a book review or literary thought to share with the community."
            action={
              <Link
                to="/blog/addBlog"
                className="inline-block px-5 py-2.5 rounded-full bg-gray-900 text-white text-sm font-bold"
              >
                Write a Story
              </Link>
            }
          />
        ) : (
          blogs.map((blog) => (
            <BlogCard
              key={blog._id}
              blog={blog}
              showStatusBadge
              onToggleLike={(id) => void handleToggleLike(id)}
              onToggleSave={(id) => void handleToggleSave(id)}
            />
          ))
        )}
      </div>
    </BlogLayout>
  );
}
