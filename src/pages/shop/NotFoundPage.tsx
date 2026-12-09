import { Link, useNavigate } from 'react-router-dom';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white flex flex-col justify-between p-6">
      <div className="flex-1 flex items-center justify-center">
        <div className="max-w-xl w-full text-center space-y-6">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-white/10 backdrop-blur border border-white/20 shadow-2xl">
            <i className="fas fa-book-open text-4xl text-indigo-300" />
          </div>

          <h1 className="text-7xl sm:text-8xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-orange-400">
            404
          </h1>
          <h2 className="text-2xl sm:text-3xl font-bold">Chapter Not Found</h2>
          <p className="text-gray-300 text-sm sm:text-base max-w-md mx-auto">
            The page you are looking for might have been moved, renamed, or does not exist in our library.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              to="/"
              className="px-7 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition shadow-lg"
            >
              <i className="fas fa-home mr-2" />
              Back to Home
            </Link>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-7 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm transition cursor-pointer"
            >
              <i className="fas fa-arrow-left mr-2" />
              Go Back
            </button>
          </div>

          <div className="pt-8 border-t border-white/10 flex flex-wrap justify-center gap-6 text-xs text-indigo-200 font-semibold">
            <Link to="/" className="hover:text-white">
              Browse Books
            </Link>
            <Link to="/blog" className="hover:text-white">
              ReadNest Blog
            </Link>
            <Link to="/cart" className="hover:text-white">
              Shopping Cart
            </Link>
          </div>
        </div>
      </div>

      <footer className="text-center text-xs text-gray-500 pt-8">
        &copy; 2026 ReadNest. All rights reserved.
      </footer>
    </div>
  );
}
