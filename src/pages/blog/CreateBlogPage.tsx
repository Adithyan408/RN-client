import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { BlogLayout } from '../../components/layout/BlogLayout';
import { useUI } from '../../context/UIContext';
import { extractErrorMessage } from '../../services/api';
import { blogService } from '../../services/blog.service';

export function CreateBlogPage() {
  const navigate = useNavigate();
  const { showToast } = useUI();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      showToast('Title and story content are required.', 'error');
      return;
    }

    try {
      setSubmitting(true);
      await blogService.createBlog({
        title: title.trim(),
        content,
      });
      showToast('Story published successfully!', 'success');
      navigate('/blog');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to publish story'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BlogLayout pageTitle="Publish Story" showBackButton hideSidebar>
      <div className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-10 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
              Story Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your story a compelling headline..."
              required
              className="w-full px-4 py-3 rounded-xl border border-gray-300 text-lg font-bold focus:outline-none focus:border-gray-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
              Story Content
            </label>
            <textarea
              rows={12}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share your thoughts, book reviews, or reading notes..."
              required
              className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm leading-relaxed focus:outline-none focus:border-gray-900"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/blog')}
              className="px-5 py-2.5 rounded-full border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-7 py-2.5 rounded-full bg-gray-900 text-white text-sm font-bold hover:bg-gray-800 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Publishing...' : 'Publish Story'}
            </button>
          </div>
        </form>
      </div>
    </BlogLayout>
  );
}
