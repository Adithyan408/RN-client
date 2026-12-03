import { useEffect, useState } from 'react';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { BlogLayout } from '../../components/layout/BlogLayout';
import { useUI } from '../../context/UIContext';
import { extractErrorMessage } from '../../services/api';
import { blogService, type BlogInsightsResponse } from '../../services/blog.service';

export function BlogInsightsPage() {
  const { showToast } = useUI();
  const [insights, setInsights] = useState<BlogInsightsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    blogService
      .getInsights()
      .then((res) => {
        if (active) setInsights(res);
      })
      .catch((err) => {
        if (active) showToast(extractErrorMessage(err, 'Failed to load insights'), 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  return (
    <BlogLayout pageTitle="Author Insights">
      <div className="max-w-4xl mx-auto">
        {loading || !insights ? (
          <LoadingSpinner message="Calculating insights..." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
              <div className="w-11 h-11 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mb-4">
                <i className="fas fa-heart text-lg" />
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Likes Received
              </p>
              <p className="text-3xl font-black text-gray-900 mt-1">{insights.likes}</p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                <i className="fas fa-comments text-lg" />
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Comments
              </p>
              <p className="text-3xl font-black text-gray-900 mt-1">{insights.comments}</p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                <i className="fas fa-pen-nib text-lg" />
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Stories Published
              </p>
              <p className="text-3xl font-black text-gray-900 mt-1">{insights.posts}</p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                <i className="fas fa-chart-line text-lg" />
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Your Interactions
              </p>
              <p className="text-3xl font-black text-gray-900 mt-1">{insights.interactions}</p>
            </div>
          </div>
        )}
      </div>
    </BlogLayout>
  );
}
