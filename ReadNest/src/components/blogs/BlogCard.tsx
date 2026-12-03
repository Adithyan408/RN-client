import { Link } from 'react-router-dom';
import type { BlogItem } from '../../types/blog.types';
import { formatDate } from '../../utils/formatters';

interface BlogCardProps {
  blog: BlogItem;
  showStatusBadge?: boolean;
  onToggleLike: (blogId: string) => void;
  onToggleSave: (blogId: string) => void;
  onShare?: (blog: BlogItem) => void;
}

export function BlogCard({
  blog,
  showStatusBadge = false,
  onToggleLike,
  onToggleSave,
  onShare,
}: BlogCardProps) {
  return (
    <article className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-sm hover:shadow-md transition">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-sm">
            {(blog.author?.name || 'R').charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">
              {blog.author?.name || 'Reader'}
            </p>
            <p className="text-xs text-gray-400">{formatDate(blog.createdAt)}</p>
          </div>
        </div>

        {showStatusBadge && (
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
              blog.isBlocked
                ? 'bg-red-100 text-red-700'
                : 'bg-emerald-100 text-emerald-700'
            }`}
          >
            {blog.isBlocked ? 'Blocked' : 'Published'}
          </span>
        )}
      </div>

      <Link to={`/blogs/${blog._id}`} className="block group">
        <h2 className="text-lg sm:text-xl font-bold text-gray-900 group-hover:text-indigo-600 transition mb-4">
          {blog.title}
        </h2>
      </Link>

      <div className="flex items-center justify-between pt-3 border-t border-gray-100 text-sm text-gray-500">
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => onToggleLike(blog._id)}
            className={`flex items-center gap-1.5 transition cursor-pointer ${
              blog.userLiked ? 'text-red-500 font-semibold' : 'hover:text-red-500'
            }`}
          >
            <i className={blog.userLiked ? 'fas fa-heart' : 'far fa-heart'} />
            <span>{blog.likeCount ?? 0}</span>
          </button>

          <Link
            to={`/blogs/${blog._id}`}
            className="flex items-center gap-1.5 hover:text-indigo-600 transition"
          >
            <i className="far fa-comment" />
            <span>{blog.commentCount ?? 0}</span>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onToggleSave(blog._id)}
            className={`p-1.5 rounded-lg transition cursor-pointer ${
              blog.isSaved ? 'text-indigo-600' : 'text-gray-400 hover:text-gray-700'
            }`}
            aria-label={blog.isSaved ? 'Unsave blog' : 'Save blog'}
          >
            <i className={blog.isSaved ? 'fas fa-bookmark' : 'far fa-bookmark'} />
          </button>

          {onShare && (
            <button
              type="button"
              onClick={() => onShare(blog)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 transition cursor-pointer"
              aria-label="Share blog"
            >
              <i className="fas fa-share-nodes" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
